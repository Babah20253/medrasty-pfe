from django.db import transaction
from django.db.models import Max
from rest_framework import serializers

from academics.models import (
    AcademicYear,
    AcademicModule,
    ClassChangeRequest,
    CycleLevel,
    DepartmentSpecialty,
    Level,
    LevelPeriod,
    SchoolClass,
    SpecialtyChangeRequest,
    StructuredSubject,
    StudyCycle,
    Student,
    StudentDocument,
    Subject,
    TeachingAssignment,
    UniversityDepartment,
)
from accounts.models import ParentProfile, TeacherProfile, User
from accounts.phone_validators import validate_mauritanian_phone
from schools.models import School


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = ['id', 'school', 'name', 'start_date', 'end_date', 'is_active']


class LevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Level
        fields = ['id', 'name', 'order', 'school_cycle']


class ClassSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source='level.name', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    specialty_name = serializers.CharField(source='specialty.name', read_only=True)
    student_count = serializers.SerializerMethodField()

    class Meta:
        model = SchoolClass
        fields = [
            'id',
            'school',
            'level',
            'level_name',
            'academic_year',
            'department',
            'department_name',
            'specialty',
            'specialty_name',
            'cycle',
            'cycle_level',
            'name',
            'capacity',
            'is_active',
            'student_count',
        ]
        extra_kwargs = {
            'level': {'required': False},
        }
        validators = []

    def get_student_count(self, obj):
        return obj.students.filter(is_active=True).count()

    def validate(self, attrs):
        request = self.context['request']
        school = attrs.get('school') or getattr(self.instance, 'school', None)
        academic_year = attrs.get('academic_year') or getattr(self.instance, 'academic_year', None)
        level = attrs.get('level') or getattr(self.instance, 'level', None)
        department = attrs.get('department') or getattr(self.instance, 'department', None)
        specialty = attrs.get('specialty') or getattr(self.instance, 'specialty', None)
        cycle = attrs.get('cycle') or getattr(self.instance, 'cycle', None)
        cycle_level = attrs.get('cycle_level') or getattr(self.instance, 'cycle_level', None)

        if request.user.role != 'superadmin' and school and school.id != request.user.school_id:
            raise serializers.ValidationError('Cross-school class creation is not allowed.')

        if school and academic_year and academic_year.school_id != school.id:
            raise serializers.ValidationError('academic_year must belong to the same school.')

        if school and school.school_type == School.SchoolType.UNIVERSITY:
            required_map = {
                'department': department,
                'specialty': specialty,
                'cycle': cycle,
                'cycle_level': cycle_level,
            }
            missing = [key for key, value in required_map.items() if value is None]
            if missing:
                raise serializers.ValidationError({field: 'This field is required for university classes.' for field in missing})

            if department and department.university_id != school.id:
                raise serializers.ValidationError({'department': 'Department must belong to the same university.'})

            if specialty and department and specialty.department_id != department.id:
                raise serializers.ValidationError({'specialty': 'Specialty must belong to selected department.'})

            if cycle_level and cycle and cycle_level.cycle_id != cycle.id:
                raise serializers.ValidationError({'cycle_level': 'Cycle level must belong to selected cycle.'})

            if cycle_level and level and level.name != cycle_level.name:
                raise serializers.ValidationError({'level': 'Selected level must match cycle_level name.'})

            if cycle_level and not level:
                attrs['level'], _ = Level.objects.get_or_create(
                    name=cycle_level.name,
                    defaults={
                        'order': cycle_level.order,
                        'school_cycle': Level.SchoolCycle.UNIVERSITY,
                    },
                )
        else:
            if department or specialty:
                raise serializers.ValidationError('department and specialty are only for university classes.')

            if not cycle:
                raise serializers.ValidationError({'cycle': 'This field is required for school classes.'})
            if not cycle_level:
                raise serializers.ValidationError({'cycle_level': 'This field is required for school classes.'})

            if cycle_level and cycle and cycle_level.cycle_id != cycle.id:
                raise serializers.ValidationError({'cycle_level': 'Cycle level must belong to selected cycle.'})

            if cycle_level and not attrs.get('level'):
                attrs['level'], _ = Level.objects.get_or_create(
                    name=cycle_level.name,
                    defaults={'order': cycle_level.order, 'school_cycle': Level.SchoolCycle.PRIMARY},
                )

        resolved_level = attrs.get('level') or level
        if school and academic_year and resolved_level and attrs.get('name'):
            existing = SchoolClass.objects.filter(
                school=school,
                academic_year=academic_year,
                level=resolved_level,
                name=attrs['name'],
            )
            if self.instance is not None:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                raise serializers.ValidationError('A class with this school, level, name and academic_year already exists.')

        return attrs


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ['id', 'name', 'is_active']


class StudentSerializer(serializers.ModelSerializer):
    department = serializers.PrimaryKeyRelatedField(queryset=UniversityDepartment.objects.all(), write_only=True, required=False)
    cycle = serializers.PrimaryKeyRelatedField(queryset=StudyCycle.objects.all(), write_only=True, required=False)
    cycle_level = serializers.PrimaryKeyRelatedField(queryset=CycleLevel.objects.all(), write_only=True, required=False)
    parent_name = serializers.CharField(write_only=True, required=False, allow_blank=False)
    class_name = serializers.CharField(source='current_class.name', read_only=True)
    parent_full_name = serializers.CharField(source='parent.user.full_name', read_only=True)
    parent_user_id = serializers.IntegerField(source='parent.user.id', read_only=True)
    parent_phone = serializers.CharField(source='parent.user.phone', read_only=True)
    parent_phone = serializers.CharField(write_only=True, required=False)
    parent_password = serializers.CharField(write_only=True, required=False, min_length=6)
    student_phone = serializers.CharField(write_only=True, required=False)
    student_password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = Student
        fields = [
            'id',
            'school',
            'parent',
            'parent_full_name',
            'parent_user_id',
            'parent_phone',
            'department',
            'cycle',
            'cycle_level',
            'parent_name',
            'parent_password',
            'student_phone',
            'student_password',
            'current_class',
            'class_name',
            'academic_year',
            'specialty',
            'full_name',
            'gender',
            'birth_date',
            'nni',
            'profile_photo',
            'registration_number',
            'call_number',
            'student_type',
            'status',
            'is_active',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'student_type', 'call_number']
        validators = []
        extra_kwargs = {
            'parent': {'required': False, 'allow_null': True},
            'registration_number': {'required': False, 'allow_blank': True},
            'nni': {'required': False, 'allow_blank': True},
            'profile_photo': {'required': False},
        }

    def validate(self, attrs):
        request = self.context['request']
        school = attrs.get('school') or getattr(self.instance, 'school', None)
        parent = attrs.get('parent') or getattr(self.instance, 'parent', None)
        current_class = attrs.get('current_class') or getattr(self.instance, 'current_class', None)
        academic_year = attrs.get('academic_year') or getattr(self.instance, 'academic_year', None)
        specialty = attrs.get('specialty') if 'specialty' in attrs else getattr(self.instance, 'specialty', None)
        department = attrs.get('department')
        cycle = attrs.get('cycle')
        cycle_level = attrs.get('cycle_level')
        parent_name = attrs.get('parent_name')
        parent_phone = attrs.get('parent_phone')
        parent_password = attrs.get('parent_password')
        student_phone = attrs.get('student_phone')
        student_password = attrs.get('student_password')
        registration_number = attrs.get('registration_number')

        if request.user.role != 'superadmin' and school and school.id != request.user.school_id:
            raise serializers.ValidationError('Cross-school student write is not allowed.')

        if parent and school and parent.school_id != school.id:
            raise serializers.ValidationError('Parent must belong to the same school.')

        if current_class and school and current_class.school_id != school.id:
            raise serializers.ValidationError('Class must belong to the same school.')

        class_is_changing = (
            self.instance is None or
            (current_class and current_class.pk != self.instance.current_class_id)
        )
        if current_class and class_is_changing and current_class.capacity is not None:
            active_count = current_class.students.filter(is_active=True).exclude(
                pk=self.instance.pk if self.instance else None
            ).count()
            if active_count >= current_class.capacity:
                raise serializers.ValidationError(
                    {'current_class': f'Cette classe est complète ({active_count}/{current_class.capacity} élèves).'}
                )

        if academic_year and school and academic_year.school_id != school.id:
            raise serializers.ValidationError('Academic year must belong to the same school.')

        if specialty and school and specialty.department.university_id != school.id:
            raise serializers.ValidationError('Specialty must belong to the same university as school.')

        if specialty and school and school.school_type != School.SchoolType.UNIVERSITY:
            raise serializers.ValidationError('Specialty is only supported for university students.')

        creating = self.instance is None
        has_parent_link = parent is not None
        has_parent_form = bool(parent_name or parent_phone or parent_password)
        has_student_credentials = bool(student_phone or student_password)
        is_university = bool(school and school.school_type == School.SchoolType.UNIVERSITY)

        if creating and not has_parent_link and not has_parent_form and not has_student_credentials:
            if is_university:
                raise serializers.ValidationError(
                    {'parent': 'Provide parent id, parent_name/parent_phone/parent_password, or student_phone/student_password.'}
                )
            raise serializers.ValidationError({'parent': 'Provide parent id or parent_name/parent_phone/parent_password.'})

        if has_parent_link and (has_parent_form or has_student_credentials):
            raise serializers.ValidationError('Use either parent id or automatic parent creation fields, not both.')

        if has_parent_form and has_student_credentials:
            raise serializers.ValidationError('Use either parent fields or student_phone/student_password, not both.')

        if is_university:
            resolved_registration_number = registration_number
            if resolved_registration_number is None and self.instance is not None:
                resolved_registration_number = self.instance.registration_number
            if not resolved_registration_number:
                raise serializers.ValidationError({'registration_number': 'This field is required for university students.'})

        if is_university and creating:
            required_map = {
                'department': department,
                'specialty': specialty,
                'cycle': cycle,
                'cycle_level': cycle_level,
                'current_class': current_class,
            }
            missing = [field for field, value in required_map.items() if value is None]
            if missing:
                raise serializers.ValidationError({field: 'This field is required for university student creation.' for field in missing})

            if department and department.university_id != school.id:
                raise serializers.ValidationError({'department': 'Department must belong to the same university.'})

            if specialty and department and specialty.department_id != department.id:
                raise serializers.ValidationError({'specialty': 'Specialty must belong to selected department.'})

            if cycle_level and cycle and cycle_level.cycle_id != cycle.id:
                raise serializers.ValidationError({'cycle_level': 'Cycle level must belong to selected cycle.'})

            if current_class and department and current_class.department_id != department.id:
                raise serializers.ValidationError({'current_class': 'Class must belong to selected department.'})

            if current_class and specialty and current_class.specialty_id != specialty.id:
                raise serializers.ValidationError({'current_class': 'Class must belong to selected specialty.'})

            if current_class and cycle and current_class.cycle_id != cycle.id:
                raise serializers.ValidationError({'current_class': 'Class must belong to selected cycle.'})

            if current_class and cycle_level and current_class.cycle_level_id != cycle_level.id:
                raise serializers.ValidationError({'current_class': 'Class must belong to selected cycle level.'})

        if has_student_credentials:
            if not is_university:
                raise serializers.ValidationError(
                    {'student_phone': 'student_phone/student_password mode is only allowed for university student creation.'}
                )
            if not student_phone:
                raise serializers.ValidationError({'student_phone': 'This field is required.'})
            if not student_password:
                raise serializers.ValidationError({'student_password': 'This field is required.'})

            normalized_student_phone = validate_mauritanian_phone(student_phone)
            attrs['student_phone'] = normalized_student_phone
            if User.objects.filter(phone=normalized_student_phone).exists():
                raise serializers.ValidationError({'student_phone': 'This phone is already used by another account.'})
            attrs['auto_parent_name'] = attrs.get('full_name') or getattr(self.instance, 'full_name', None)

        if has_parent_form:
            if not parent_phone:
                raise serializers.ValidationError({'parent_phone': 'This field is required.'})

            normalized_phone = validate_mauritanian_phone(parent_phone)
            attrs['parent_phone'] = normalized_phone
            existing_user = User.objects.filter(phone=normalized_phone).first()
            if existing_user:
                if existing_user.role != User.Role.PARENT:
                    raise serializers.ValidationError({'parent_phone': 'This phone is already used by a non-parent account.'})
                if not hasattr(existing_user, 'parent_profile'):
                    raise serializers.ValidationError({'parent_phone': 'Parent profile is missing for this account.'})
                resolved_parent = existing_user.parent_profile
                if school and resolved_parent.school_id != school.id:
                    raise serializers.ValidationError({'parent_phone': 'Existing parent belongs to another institution.'})
                attrs['resolved_parent'] = resolved_parent
            else:
                missing = []
                if not parent_name:
                    missing.append('parent_name')
                if not parent_password:
                    missing.append('parent_password')
                if missing:
                    raise serializers.ValidationError({field: 'This field is required when parent does not exist.' for field in missing})

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        parent = validated_data.pop('parent', None)
        resolved_parent = validated_data.pop('resolved_parent', None)
        validated_data.pop('department', None)
        validated_data.pop('cycle', None)
        validated_data.pop('cycle_level', None)
        parent_name = validated_data.pop('parent_name', None)
        parent_phone = validated_data.pop('parent_phone', None)
        parent_password = validated_data.pop('parent_password', None)
        student_phone = validated_data.pop('student_phone', None)
        student_password = validated_data.pop('student_password', None)
        auto_parent_name = validated_data.pop('auto_parent_name', None)
        school = validated_data['school']

        if parent is None and resolved_parent is not None:
            parent = resolved_parent

        if parent is None:
            if student_phone and student_password:
                parent_phone = student_phone
                parent_password = student_password
                parent_name = auto_parent_name or validated_data.get('full_name')

            parent_user = User.objects.create_user(
                phone=parent_phone,
                password=parent_password,
                role=User.Role.PARENT,
                full_name=parent_name,
            )
            parent = ParentProfile.objects.create(user=parent_user, school=school)

        if school.school_type == School.SchoolType.UNIVERSITY:
            validated_data['student_type'] = Student.StudentType.UNIVERSITY_STUDENT
            validated_data['call_number'] = None
        else:
            validated_data['student_type'] = Student.StudentType.SCHOOL_STUDENT
            validated_data['registration_number'] = validated_data.get('registration_number', '')

            current_class = validated_data.get('current_class')
            academic_year = validated_data.get('academic_year')
            if current_class is not None and academic_year is not None:
                # Lock class row to serialize call number assignment per class/year.
                SchoolClass.objects.select_for_update().filter(pk=current_class.pk).exists()
                last_call_number = (
                    Student.objects.select_for_update()
                    .filter(current_class=current_class, academic_year=academic_year, call_number__isnull=False)
                    .aggregate(last=Max('call_number'))['last']
                    or 0
                )
                validated_data['call_number'] = last_call_number + 1

        validated_data['parent'] = parent
        return Student.objects.create(**validated_data)

    @transaction.atomic
    def update(self, instance, validated_data):
        validated_data.pop('department', None)
        validated_data.pop('cycle', None)
        validated_data.pop('cycle_level', None)
        validated_data.pop('parent_name', None)
        validated_data.pop('parent_phone', None)
        validated_data.pop('parent_password', None)
        validated_data.pop('student_phone', None)
        validated_data.pop('student_password', None)
        validated_data.pop('auto_parent_name', None)
        validated_data.pop('resolved_parent', None)

        new_class = validated_data.get('current_class')
        new_year = validated_data.get('academic_year') or instance.academic_year

        if (
            new_class is not None
            and new_class.pk != instance.current_class_id
            and instance.student_type == Student.StudentType.SCHOOL_STUDENT
        ):
            SchoolClass.objects.select_for_update().filter(pk=new_class.pk).exists()
            last_call_number = (
                Student.objects.select_for_update()
                .filter(current_class=new_class, academic_year=new_year, call_number__isnull=False)
                .exclude(pk=instance.pk)
                .aggregate(last=Max('call_number'))['last']
                or 0
            )
            validated_data['call_number'] = last_call_number + 1

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class TeachingAssignmentSerializer(serializers.ModelSerializer):
    department = serializers.PrimaryKeyRelatedField(queryset=UniversityDepartment.objects.all(), write_only=True, required=False)
    specialty = serializers.PrimaryKeyRelatedField(queryset=DepartmentSpecialty.objects.all(), write_only=True, required=False)
    cycle = serializers.PrimaryKeyRelatedField(queryset=StudyCycle.objects.all(), write_only=True, required=False)
    cycle_level = serializers.PrimaryKeyRelatedField(queryset=CycleLevel.objects.all(), write_only=True, required=False)
    module = serializers.PrimaryKeyRelatedField(queryset=AcademicModule.objects.all(), write_only=True, required=False)
    teacher = serializers.PrimaryKeyRelatedField(queryset=TeacherProfile.objects.all(), required=False, allow_null=True)
    teacher_name = serializers.CharField(write_only=True, required=False, allow_blank=False)
    teacher_phone = serializers.CharField(write_only=True, required=False)
    teacher_password = serializers.CharField(write_only=True, required=False, min_length=6)
    teacher_full_name = serializers.CharField(source='teacher.user.full_name', read_only=True)
    teacher_phone_number = serializers.CharField(source='teacher.user.phone', read_only=True)
    teacher_photo = serializers.SerializerMethodField()
    class_name = serializers.CharField(source='school_class.name', read_only=True)
    department_name = serializers.CharField(source='school_class.department.name', read_only=True, default=None)
    specialty_name = serializers.CharField(source='school_class.specialty.name', read_only=True, default=None)
    cycle_name = serializers.CharField(source='school_class.cycle.name', read_only=True, default=None)
    cycle_level_name = serializers.CharField(source='school_class.cycle_level.name', read_only=True, default=None)
    subject_name = serializers.SerializerMethodField()
    structured_subject = serializers.PrimaryKeyRelatedField(queryset=StructuredSubject.objects.all(), required=False, allow_null=True)
    structured_subject_name = serializers.CharField(source='structured_subject.name', read_only=True, default=None)
    period_name = serializers.CharField(source='structured_subject.period.name', read_only=True, default=None)

    class Meta:
        model = TeachingAssignment
        fields = [
            'id',
            'department',
            'department_name',
            'specialty',
            'specialty_name',
            'cycle',
            'cycle_name',
            'cycle_level',
            'cycle_level_name',
            'module',
            'teacher',
            'teacher_full_name',
            'teacher_phone_number',
            'teacher_photo',
            'teacher_name',
            'teacher_phone',
            'teacher_password',
            'school_class',
            'class_name',
            'subject',
            'subject_name',
            'structured_subject',
            'structured_subject_name',
            'period_name',
            'academic_year',
        ]
        validators = []

    def get_subject_name(self, obj):
        if obj.subject_id:
            return obj.subject.name
        return None

    def get_teacher_photo(self, obj):
        request = self.context.get('request')
        photo = obj.teacher.user.profile_photo
        if photo and request:
            return request.build_absolute_uri(photo.url)
        return None

    def validate(self, attrs):
        request = self.context['request']
        teacher = attrs.get('teacher') or getattr(self.instance, 'teacher', None)
        teacher_name = attrs.get('teacher_name')
        teacher_phone = attrs.get('teacher_phone')
        teacher_password = attrs.get('teacher_password')
        department = attrs.get('department')
        specialty = attrs.get('specialty')
        cycle = attrs.get('cycle')
        cycle_level = attrs.get('cycle_level')
        module = attrs.get('module')
        school_class = attrs.get('school_class') or getattr(self.instance, 'school_class', None)
        subject = attrs.get('subject') or getattr(self.instance, 'subject', None)
        structured_subject = attrs.get('structured_subject') or getattr(self.instance, 'structured_subject', None)
        academic_year = attrs.get('academic_year') or getattr(self.instance, 'academic_year', None)

        has_teacher_form = bool(teacher_name or teacher_phone or teacher_password)
        if teacher is None and not has_teacher_form:
            raise serializers.ValidationError({'teacher': 'Provide teacher id or teacher_name/teacher_phone/teacher_password.'})
        if teacher and has_teacher_form:
            raise serializers.ValidationError('Use either teacher id or teacher_name/teacher_phone/teacher_password, not both.')

        if teacher is None and has_teacher_form:
            missing = []
            if not teacher_name:
                missing.append('teacher_name')
            if not teacher_phone:
                missing.append('teacher_phone')
            if not teacher_password:
                missing.append('teacher_password')
            if missing:
                raise serializers.ValidationError({field: 'This field is required.' for field in missing})

            normalized_phone = validate_mauritanian_phone(teacher_phone)
            attrs['teacher_phone'] = normalized_phone
            if User.objects.filter(phone=normalized_phone).exists():
                raise serializers.ValidationError({'teacher_phone': 'This phone already exists.'})

        teacher = attrs.get('teacher') or teacher
        if not school_class or not academic_year:
            return attrs

        class_school_id = school_class.school_id
        class_school = school_class.school
        if request.user.role != 'superadmin' and class_school_id != request.user.school_id:
            raise serializers.ValidationError('Cross-school assignment is not allowed.')

        if academic_year.school_id != class_school_id:
            raise serializers.ValidationError('Academic year must belong to the same school as class.')

        if teacher and teacher.school_id != class_school_id:
            raise serializers.ValidationError('Teacher must belong to the same school as class.')

        if class_school.school_type == School.SchoolType.UNIVERSITY:
            required_map = {
                'department': department,
                'specialty': specialty,
                'cycle': cycle,
                'cycle_level': cycle_level,
            }
            missing = [field for field, value in required_map.items() if value is None]
            if missing:
                raise serializers.ValidationError({field: 'This field is required for university assignment.' for field in missing})

            if not structured_subject:
                raise serializers.ValidationError({'structured_subject': 'This field is required for university assignment.'})

            if department and department.university_id != class_school_id:
                raise serializers.ValidationError({'department': 'Department must belong to the same university.'})

            if specialty and department and specialty.department_id != department.id:
                raise serializers.ValidationError({'specialty': 'Specialty must belong to selected department.'})

            if cycle_level and cycle and cycle_level.cycle_id != cycle.id:
                raise serializers.ValidationError({'cycle_level': 'Cycle level must belong to selected cycle.'})

            if department and school_class.department_id != department.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected department.'})

            if specialty and school_class.specialty_id != specialty.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected specialty.'})

            if cycle and school_class.cycle_id != cycle.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected cycle.'})

            if cycle_level and school_class.cycle_level_id != cycle_level.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected cycle level.'})

            if structured_subject.university_id != class_school_id:
                raise serializers.ValidationError({'structured_subject': 'Structured subject must belong to the same university.'})

            if module and structured_subject.module_id != module.id:
                raise serializers.ValidationError({'structured_subject': 'Structured subject must belong to selected module.'})

            existing = TeachingAssignment.objects.filter(
                school_class=school_class,
                structured_subject=structured_subject,
                academic_year=academic_year,
            )
            if self.instance is not None:
                existing = existing.exclude(pk=self.instance.pk)
            if teacher:
                existing = existing.exclude(teacher=teacher)
            if existing.exists():
                raise serializers.ValidationError(
                    {'structured_subject': 'This subject is already assigned to another teacher for this class and academic year.'}
                )
        else:
            if not structured_subject:
                raise serializers.ValidationError({'structured_subject': 'This field is required for school assignment.'})

            if structured_subject.mode != StructuredSubject.StructureMode.SCHOOL:
                raise serializers.ValidationError({'structured_subject': 'This subject does not belong to school mode.'})

            existing_for_subject = TeachingAssignment.objects.filter(
                school_class=school_class,
                structured_subject=structured_subject,
                academic_year=academic_year,
            )
            if self.instance is not None:
                existing_for_subject = existing_for_subject.exclude(pk=self.instance.pk)
            if teacher:
                existing_for_subject = existing_for_subject.exclude(teacher=teacher)
            if existing_for_subject.exists():
                raise serializers.ValidationError(
                    {'structured_subject': 'This subject is already assigned to another teacher for this class and academic year.'}
                )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop('department', None)
        validated_data.pop('specialty', None)
        validated_data.pop('cycle', None)
        validated_data.pop('cycle_level', None)
        validated_data.pop('module', None)
        teacher = validated_data.pop('teacher', None)
        teacher_name = validated_data.pop('teacher_name', None)
        teacher_phone = validated_data.pop('teacher_phone', None)
        teacher_password = validated_data.pop('teacher_password', None)
        school_class = validated_data['school_class']

        if teacher is None and teacher_phone and teacher_password:
            teacher_user = User.objects.create_user(
                phone=teacher_phone,
                password=teacher_password,
                role=User.Role.TEACHER,
                full_name=teacher_name,
            )
            teacher = TeacherProfile.objects.create(user=teacher_user, school_id=school_class.school_id)

        validated_data['teacher'] = teacher
        return TeachingAssignment.objects.create(**validated_data)


class ClassChangeRequestSerializer(serializers.ModelSerializer):
    student_full_name = serializers.CharField(source='student.full_name', read_only=True)
    from_class_name = serializers.CharField(source='from_class.name', read_only=True)
    to_class_name = serializers.CharField(source='to_class.name', read_only=True)

    class Meta:
        model = ClassChangeRequest
        fields = [
            'id',
            'student',
            'student_full_name',
            'from_class',
            'from_class_name',
            'to_class',
            'to_class_name',
            'requested_by',
            'approved_by',
            'status',
            'reason',
            'created_at',
            'decided_at',
        ]
        read_only_fields = ['id', 'approved_by', 'status', 'decided_at', 'created_at']

    def validate(self, attrs):
        student = attrs.get('student')
        from_class = attrs.get('from_class')
        to_class = attrs.get('to_class')

        if student and from_class:
            if student.current_class_id != from_class.id:
                raise serializers.ValidationError(
                    {'from_class': "La classe 'from_class' ne correspond pas à la classe actuelle de l'étudiant."}
                )
        if from_class and to_class and from_class.id == to_class.id:
            raise serializers.ValidationError(
                {'to_class': "La classe de destination doit être différente de la classe actuelle."}
            )
        if student and to_class:
            if student.school_id != to_class.school_id:
                raise serializers.ValidationError(
                    {'to_class': "La classe de destination doit appartenir à la même école que l'étudiant."}
                )
        return attrs


class SpecialtyChangeRequestSerializer(serializers.ModelSerializer):
    student_full_name = serializers.CharField(source='student.full_name', read_only=True)
    from_specialty_name = serializers.CharField(source='from_specialty.name', read_only=True)
    to_specialty_name = serializers.CharField(source='to_specialty.name', read_only=True)

    class Meta:
        model = SpecialtyChangeRequest
        fields = [
            'id',
            'student',
            'student_full_name',
            'from_specialty',
            'from_specialty_name',
            'to_specialty',
            'to_specialty_name',
            'requested_by',
            'approved_by',
            'status',
            'reason',
            'created_at',
            'decided_at',
        ]
        read_only_fields = ['id', 'requested_by', 'approved_by', 'status', 'decided_at', 'created_at']

    def validate(self, attrs):
        student = attrs.get('student')
        from_specialty = attrs.get('from_specialty')
        to_specialty = attrs.get('to_specialty')

        if student and student.school.school_type != School.SchoolType.UNIVERSITY:
            raise serializers.ValidationError({'student': 'Student must belong to a university for specialty changes.'})

        if student and from_specialty and student.specialty_id != from_specialty.id:
            raise serializers.ValidationError({'from_specialty': 'from_specialty must match current student specialty.'})

        if from_specialty and to_specialty and from_specialty.id == to_specialty.id:
            raise serializers.ValidationError({'to_specialty': 'Destination specialty must be different.'})

        if student and to_specialty and to_specialty.department.university_id != student.school_id:
            raise serializers.ValidationError({'to_specialty': 'Destination specialty must belong to the same university.'})

        return attrs


class StudyCycleSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyCycle
        fields = ['id', 'name', 'institution_type', 'order', 'created_at']
        read_only_fields = ['id', 'created_at']


class CycleLevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = CycleLevel
        fields = ['id', 'cycle', 'name', 'order']


class LevelPeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = LevelPeriod
        fields = ['id', 'level', 'period_type', 'name', 'order']


class UniversityDepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = UniversityDepartment
        fields = ['id', 'university', 'name']

    def validate_university(self, value):
        if value.school_type != School.SchoolType.UNIVERSITY:
            raise serializers.ValidationError('Selected school must be a university.')
        return value


class DepartmentSpecialtySerializer(serializers.ModelSerializer):
    class Meta:
        model = DepartmentSpecialty
        fields = ['id', 'department', 'name']


class AcademicModuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicModule
        fields = ['id', 'specialty', 'level', 'period', 'name']

    def validate(self, attrs):
        level = attrs.get('level') or getattr(self.instance, 'level', None)
        period = attrs.get('period') or getattr(self.instance, 'period', None)
        if level and period and period.level_id != level.id:
            raise serializers.ValidationError('Period must belong to selected level.')
        return attrs


class StructuredSubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = StructuredSubject
        fields = [
            'id',
            'mode',
            'cycle',
            'level',
            'period',
            'university',
            'department',
            'specialty',
            'module',
            'name',
            'coefficient',
            'is_active',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        mode = attrs.get('mode') or getattr(self.instance, 'mode', None)
        cycle = attrs.get('cycle') or getattr(self.instance, 'cycle', None)
        level = attrs.get('level') or getattr(self.instance, 'level', None)
        period = attrs.get('period') or getattr(self.instance, 'period', None)
        university = attrs.get('university') or getattr(self.instance, 'university', None)
        department = attrs.get('department') or getattr(self.instance, 'department', None)
        specialty = attrs.get('specialty') or getattr(self.instance, 'specialty', None)
        module = attrs.get('module') or getattr(self.instance, 'module', None)

        if level and cycle and level.cycle_id != cycle.id:
            raise serializers.ValidationError('Selected level does not belong to selected cycle.')

        if period and level and period.level_id != level.id:
            raise serializers.ValidationError('Selected period does not belong to selected level.')

        if mode == StructuredSubject.StructureMode.UNIVERSITY:
            required = {
                'university': university,
                'department': department,
                'specialty': specialty,
                'module': module,
                'period': period,
            }
            missing = [key for key, value in required.items() if value is None]
            if missing:
                raise serializers.ValidationError({k: 'This field is required for university mode.' for k in missing})

            if university and university.school_type != School.SchoolType.UNIVERSITY:
                raise serializers.ValidationError({'university': 'Selected school must be a university.'})

            if department and university and department.university_id != university.id:
                raise serializers.ValidationError({'department': 'Department must belong to selected university.'})

            if specialty and department and specialty.department_id != department.id:
                raise serializers.ValidationError({'specialty': 'Specialty must belong to selected department.'})

            if module and specialty and module.specialty_id != specialty.id:
                raise serializers.ValidationError({'module': 'Module must belong to selected specialty.'})

            if module and period and module.period_id != period.id:
                raise serializers.ValidationError({'period': 'Period must match selected module.'})

        elif mode == StructuredSubject.StructureMode.SCHOOL:
            if any([university, department, specialty, module]):
                raise serializers.ValidationError('University fields are not allowed in school mode.')

        return attrs


class StudentDocumentSerializer(serializers.ModelSerializer):
    document_type_display = serializers.CharField(source='get_document_type_display', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)

    class Meta:
        model = StudentDocument
        fields = [
            'id',
            'student',
            'student_name',
            'document_type',
            'document_type_display',
            'label',
            'file',
            'uploaded_at',
        ]
        read_only_fields = ['id', 'uploaded_at']
        extra_kwargs = {
            'label': {'required': False, 'allow_blank': True},
        }

