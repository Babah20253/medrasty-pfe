from rest_framework import serializers

from academics.models import CycleLevel, DepartmentSpecialty, Level, SchoolClass, Student, StudyCycle, UniversityDepartment
from schools.models import School
from notifications.models import Announcement, AnnouncementAttachment, AnnouncementDelivery, EventNotification, OTPCode, SMSLog
from notifications.services import resolve_target_students, resolve_target_users, send_password_reset_otp, verify_password_reset_otp
from accounts.phone_validators import validate_mauritanian_phone


class OTPCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = OTPCode
        fields = ['id', 'phone', 'code', 'purpose', 'expires_at', 'is_used', 'created_at']
        read_only_fields = ['id', 'expires_at', 'is_used', 'created_at']


class SMSLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = SMSLog
        fields = ['id', 'phone', 'message', 'purpose', 'status', 'sent_at', 'failure_reason']


class SendOTPSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=8)

    def validate_phone(self, value):
        return validate_mauritanian_phone(value)

    def create(self, validated_data):
        return send_password_reset_otp(validated_data['phone'])


class VerifyOTPSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=8)
    code = serializers.CharField(max_length=6)

    def validate_phone(self, value):
        return validate_mauritanian_phone(value)

    def validate(self, attrs):
        if not verify_password_reset_otp(phone=attrs['phone'], code=attrs['code']):
            raise serializers.ValidationError('Invalid or expired OTP.')
        return attrs


class AnnouncementAttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = AnnouncementAttachment
        fields = ['id', 'attachment_type', 'original_name', 'file', 'url', 'created_at']
        read_only_fields = ['id', 'attachment_type', 'original_name', 'url', 'created_at']

    def get_url(self, obj):
        request = self.context.get('request')
        if not obj.file:
            return None
        if request is None:
            return obj.file.url
        return request.build_absolute_uri(obj.file.url)


class _AnnouncementTargetingMixin(serializers.Serializer):
    school_cycle = serializers.ChoiceField(
        choices=[
            Level.SchoolCycle.PRIMARY,
            Level.SchoolCycle.COLLEGE,
            Level.SchoolCycle.HIGH_SCHOOL,
        ],
        required=False,
        allow_blank=False,
    )
    level = serializers.PrimaryKeyRelatedField(queryset=Level.objects.all(), required=False, allow_null=True)
    department = serializers.PrimaryKeyRelatedField(queryset=UniversityDepartment.objects.all(), required=False, allow_null=True)
    specialty = serializers.PrimaryKeyRelatedField(queryset=DepartmentSpecialty.objects.all(), required=False, allow_null=True)
    cycle = serializers.PrimaryKeyRelatedField(queryset=StudyCycle.objects.all(), required=False, allow_null=True)
    cycle_level = serializers.PrimaryKeyRelatedField(queryset=CycleLevel.objects.all(), required=False, allow_null=True)
    school_class = serializers.PrimaryKeyRelatedField(queryset=SchoolClass.objects.all(), required=False, allow_null=True)
    student = serializers.PrimaryKeyRelatedField(queryset=Student.objects.all(), required=False, allow_null=True)

    def _validate_targeting(self, attrs):
        school = self.context['school']
        school_cycle = attrs.get('school_cycle')
        level = attrs.get('level')
        department = attrs.get('department')
        specialty = attrs.get('specialty')
        cycle = attrs.get('cycle')
        cycle_level = attrs.get('cycle_level')
        school_class = attrs.get('school_class')
        student = attrs.get('student')

        if school.school_type == School.SchoolType.SCHOOL:
            if any([department, specialty, cycle, cycle_level]):
                raise serializers.ValidationError('department, specialty, cycle and cycle_level are only for university announcements.')
            if level and level.school_cycle not in {
                Level.SchoolCycle.PRIMARY,
                Level.SchoolCycle.COLLEGE,
                Level.SchoolCycle.HIGH_SCHOOL,
            }:
                raise serializers.ValidationError({'level': 'Selected level is not a school level.'})
            if school_class and school_class.school_id != school.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to your school.'})
            if student and student.school_id != school.id:
                raise serializers.ValidationError({'student': 'Student must belong to your school.'})
            if level and school_class and school_class.level_id != level.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected level.'})
            if school_cycle and level and level.school_cycle != school_cycle:
                raise serializers.ValidationError({'level': 'Level must belong to selected cycle.'})
            if school_cycle and school_class and school_class.level.school_cycle != school_cycle:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected cycle.'})
        else:
            if school_cycle:
                raise serializers.ValidationError({'school_cycle': 'school_cycle is only for school announcements.'})
            if school_class and school_class.school_id != school.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to your university.'})
            if student and student.school_id != school.id:
                raise serializers.ValidationError({'student': 'Student must belong to your university.'})
            if department and department.university_id != school.id:
                raise serializers.ValidationError({'department': 'Department must belong to your university.'})
            if specialty and department and specialty.department_id != department.id:
                raise serializers.ValidationError({'specialty': 'Specialty must belong to selected department.'})
            if specialty and not department and specialty.department.university_id != school.id:
                raise serializers.ValidationError({'specialty': 'Specialty must belong to your university.'})
            if cycle_level and cycle and cycle_level.cycle_id != cycle.id:
                raise serializers.ValidationError({'cycle_level': 'Cycle level must belong to selected cycle.'})
            if school_class and department and school_class.department_id != department.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected department.'})
            if school_class and specialty and school_class.specialty_id != specialty.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected specialty.'})
            if school_class and cycle and school_class.cycle_id != cycle.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected cycle.'})
            if school_class and cycle_level and school_class.cycle_level_id != cycle_level.id:
                raise serializers.ValidationError({'school_class': 'Class must belong to selected cycle level.'})

        if student and school_class and student.current_class_id != school_class.id:
            raise serializers.ValidationError({'student': 'Student must belong to selected class.'})
        if student and level and student.current_class.level_id != level.id:
            raise serializers.ValidationError({'student': 'Student must belong to selected level.'})

        return attrs

    def build_filters(self, attrs):
        return {
            'school_cycle': attrs.get('school_cycle'),
            'level': attrs.get('level'),
            'department': attrs.get('department'),
            'specialty': attrs.get('specialty'),
            'cycle': attrs.get('cycle'),
            'cycle_level': attrs.get('cycle_level'),
            'school_class': attrs.get('school_class'),
            'student': attrs.get('student'),
        }


class AnnouncementPreviewSerializer(_AnnouncementTargetingMixin, serializers.Serializer):
    target_audience = serializers.ChoiceField(choices=Announcement.TargetAudience.choices, required=False)

    def validate(self, attrs):
        attrs = self._validate_targeting(attrs)
        school = self.context['school']
        if 'target_audience' not in attrs:
            attrs['target_audience'] = (
                Announcement.TargetAudience.STUDENTS
                if school.school_type == School.SchoolType.UNIVERSITY
                else Announcement.TargetAudience.PARENTS
            )

        filters = self.build_filters(attrs)
        students, users = resolve_target_users(
            school=school,
            filters=filters,
            target_audience=attrs['target_audience'],
        )
        attrs['preview_students'] = students
        attrs['preview_users'] = users
        return attrs


class AnnouncementCreateSerializer(_AnnouncementTargetingMixin, serializers.ModelSerializer):
    images = serializers.ListField(child=serializers.FileField(), write_only=True, required=False)
    documents = serializers.ListField(child=serializers.FileField(), write_only=True, required=False)

    class Meta:
        model = Announcement
        fields = [
            'id',
            'title',
            'message',
            'target_audience',
            'is_urgent',
            'school_cycle',
            'level',
            'department',
            'specialty',
            'cycle',
            'cycle_level',
            'school_class',
            'student',
            'images',
            'documents',
            'recipient_count',
            'push_ready',
            'sent_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'recipient_count', 'push_ready', 'sent_at', 'created_at', 'updated_at']

    def _validate_files(self, images, documents):
        for image in images:
            name = (getattr(image, 'name', '') or '').lower()
            if not any(name.endswith(ext) for ext in ('.jpg', '.jpeg', '.png', '.webp', '.gif')):
                raise serializers.ValidationError({'images': 'Only image files are allowed (jpg, jpeg, png, webp, gif).'})
        for document in documents:
            name = (getattr(document, 'name', '') or '').lower()
            if not name.endswith('.pdf'):
                raise serializers.ValidationError({'documents': 'Only PDF documents are allowed.'})

    def validate(self, attrs):
        attrs = self._validate_targeting(attrs)
        school = self.context['school']
        attrs.setdefault(
            'target_audience',
            Announcement.TargetAudience.STUDENTS
            if school.school_type == School.SchoolType.UNIVERSITY
            else Announcement.TargetAudience.PARENTS,
        )

        images = attrs.get('images', [])
        documents = attrs.get('documents', [])
        self._validate_files(images, documents)

        filters = self.build_filters(attrs)
        students, users = resolve_target_users(
            school=school,
            filters=filters,
            target_audience=attrs['target_audience'],
        )
        if not users.exists():
            raise serializers.ValidationError('No recipients found with the selected filters.')

        attrs['target_students'] = students
        attrs['target_users'] = users
        return attrs

    def create(self, validated_data):
        images = validated_data.pop('images', [])
        documents = validated_data.pop('documents', [])
        target_users = list(validated_data.pop('target_users'))
        validated_data.pop('target_students', None)

        school = self.context['school']
        request = self.context['request']
        announcement = Announcement.objects.create(
            school=school,
            created_by=request.user,
            recipient_count=len(target_users),
            **validated_data,
        )

        attachment_objects = []
        for image in images:
            attachment_objects.append(
                AnnouncementAttachment(
                    announcement=announcement,
                    file=image,
                    original_name=getattr(image, 'name', ''),
                    attachment_type=AnnouncementAttachment.AttachmentType.IMAGE,
                )
            )
        for document in documents:
            attachment_objects.append(
                AnnouncementAttachment(
                    announcement=announcement,
                    file=document,
                    original_name=getattr(document, 'name', ''),
                    attachment_type=AnnouncementAttachment.AttachmentType.PDF,
                )
            )
        if attachment_objects:
            AnnouncementAttachment.objects.bulk_create(attachment_objects)

        AnnouncementDelivery.objects.bulk_create(
            [
                AnnouncementDelivery(announcement=announcement, recipient=user)
                for user in target_users
            ],
            ignore_conflicts=True,
        )
        return announcement


class AnnouncementListSerializer(serializers.ModelSerializer):
    attachments_count = serializers.IntegerField(source='attachments.count', read_only=True)
    read_count = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = [
            'id',
            'title',
            'message',
            'target_audience',
            'recipient_count',
            'read_count',
            'attachments_count',
            'sent_at',
            'created_at',
        ]

    def get_read_count(self, obj):
        return obj.deliveries.filter(is_read=True).count()


class AnnouncementDetailSerializer(serializers.ModelSerializer):
    attachments = AnnouncementAttachmentSerializer(many=True, read_only=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    created_by_photo = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = [
            'id',
            'title',
            'message',
            'target_audience',
            'is_urgent',
            'school_cycle',
            'level',
            'department',
            'specialty',
            'cycle',
            'cycle_level',
            'school_class',
            'student',
            'recipient_count',
            'push_ready',
            'created_by',
            'created_by_name',
            'created_by_photo',
            'sent_at',
            'created_at',
            'updated_at',
            'attachments',
        ]
        read_only_fields = fields

    def get_created_by_photo(self, obj):
        if not obj.created_by or not obj.created_by.profile_photo:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.created_by.profile_photo.url)
        return obj.created_by.profile_photo.url


class AnnouncementDeliverySerializer(serializers.ModelSerializer):
    announcement = AnnouncementDetailSerializer(read_only=True)
    teacher_name = serializers.SerializerMethodField()
    subject_name = serializers.SerializerMethodField()

    is_urgent = serializers.BooleanField(source='announcement.is_urgent', read_only=True)

    class Meta:
        model = AnnouncementDelivery
        fields = ['id', 'announcement', 'teacher_name', 'subject_name', 'is_urgent', 'is_read', 'read_at', 'created_at']
        read_only_fields = fields

    def get_teacher_name(self, obj):
        creator = obj.announcement.created_by
        if creator and creator.role == 'teacher':
            return creator.full_name
        return None

    def get_subject_name(self, obj):
        if obj.announcement.structured_subject:
            return obj.announcement.structured_subject.name
        return None


class TeacherMessageCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)
    message = serializers.CharField()
    class_ids = serializers.ListField(child=serializers.IntegerField(), min_length=1)
    structured_subject_id = serializers.IntegerField(required=False, allow_null=True)
    images = serializers.ListField(child=serializers.FileField(), required=False)
    documents = serializers.ListField(child=serializers.FileField(), required=False)

    def _validate_files(self, images, documents):
        for image in images:
            name = (getattr(image, 'name', '') or '').lower()
            if not any(name.endswith(ext) for ext in ('.jpg', '.jpeg', '.png', '.webp', '.gif')):
                raise serializers.ValidationError({'images': 'Only image files are allowed (jpg, jpeg, png, webp, gif).'})
        for document in documents:
            name = (getattr(document, 'name', '') or '').lower()
            if not name.endswith('.pdf'):
                raise serializers.ValidationError({'documents': 'Only PDF documents are allowed.'})

    def validate(self, attrs):
        from academics.models import SchoolClass, StructuredSubject, Student, TeachingAssignment
        request = self.context['request']
        teacher = request.user

        class_ids = attrs['class_ids']
        structured_subject_id = attrs.get('structured_subject_id')

        assigned_class_ids = set(
            TeachingAssignment.objects.filter(teacher__user=teacher)
            .values_list('school_class_id', flat=True)
        )
        invalid = [cid for cid in class_ids if cid not in assigned_class_ids]
        if invalid:
            raise serializers.ValidationError({'class_ids': f'Classes {invalid} are not assigned to you.'})

        classes = list(SchoolClass.objects.select_related('school').filter(id__in=class_ids))
        attrs['classes'] = classes

        structured_subject = None
        if structured_subject_id:
            try:
                structured_subject = StructuredSubject.objects.get(pk=structured_subject_id)
            except StructuredSubject.DoesNotExist:
                raise serializers.ValidationError({'structured_subject_id': 'Subject not found.'})
        attrs['structured_subject'] = structured_subject

        students = Student.objects.filter(current_class_id__in=class_ids, is_active=True)
        from accounts.models import User as UserModel
        parent_users = list(UserModel.objects.filter(
            parent_profile__students__in=students
        ).distinct())
        if not parent_users:
            raise serializers.ValidationError('No parents found for the selected classes.')
        attrs['parent_users'] = parent_users

        images = attrs.get('images', [])
        documents = attrs.get('documents', [])
        self._validate_files(images, documents)

        return attrs

    def create(self, validated_data):
        from notifications.models import Announcement, AnnouncementAttachment, AnnouncementDelivery
        request = self.context['request']
        classes = validated_data['classes']
        parent_users = validated_data['parent_users']
        structured_subject = validated_data.get('structured_subject')
        images = validated_data.get('images', [])
        documents = validated_data.get('documents', [])

        school = classes[0].school

        announcement = Announcement.objects.create(
            school=school,
            created_by=request.user,
            title=validated_data['title'],
            message=validated_data['message'],
            target_audience=Announcement.TargetAudience.PARENTS,
            structured_subject=structured_subject,
            recipient_count=len(parent_users),
        )

        attachment_objects = []
        for image in images:
            attachment_objects.append(AnnouncementAttachment(
                announcement=announcement,
                file=image,
                original_name=getattr(image, 'name', ''),
                attachment_type=AnnouncementAttachment.AttachmentType.IMAGE,
            ))
        for document in documents:
            attachment_objects.append(AnnouncementAttachment(
                announcement=announcement,
                file=document,
                original_name=getattr(document, 'name', ''),
                attachment_type=AnnouncementAttachment.AttachmentType.PDF,
            ))
        if attachment_objects:
            AnnouncementAttachment.objects.bulk_create(attachment_objects)

        AnnouncementDelivery.objects.bulk_create(
            [AnnouncementDelivery(announcement=announcement, recipient=user) for user in parent_users],
            ignore_conflicts=True,
        )
        return announcement


class EventNotificationSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)

    class Meta:
        model = EventNotification
        fields = [
            'id',
            'category',
            'title',
            'message',
            'metadata',
            'student',
            'student_name',
            'teacher_name',
            'is_read',
            'read_at',
            'created_at',
        ]
        read_only_fields = fields


class AnnouncementRecipientSearchSerializer(_AnnouncementTargetingMixin, serializers.Serializer):
    q = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        return self._validate_targeting(attrs)
