from django.db.models import Q
from rest_framework import serializers

from operations.models import Absence, Grade, Incident, ReportCard, ReportCardLine, SubjectCoefficient, UniversityReportCard, UniversityReportCardLine, UniversityReportCardModule


class GradeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['id', 'student', 'subject', 'structured_subject', 'academic_year', 'period', 'type', 'test_number', 'value', 'entered_by', 'created_at']
        read_only_fields = ['id', 'created_at']
        extra_kwargs = {
            'entered_by': {'required': False, 'allow_null': True},
            'structured_subject': {'required': False, 'allow_null': True},
        }

    def validate(self, attrs):
        request = self.context['request']
        student = attrs.get('student') or getattr(self.instance, 'student', None)
        subject = attrs.get('subject') or getattr(self.instance, 'subject', None)
        academic_year = attrs.get('academic_year') or getattr(self.instance, 'academic_year', None)
        period = attrs.get('period') or getattr(self.instance, 'period', None)
        entered_by = attrs.get('entered_by') or getattr(self.instance, 'entered_by', None)
        grade_type = attrs.get('type') or getattr(self.instance, 'type', None)
        test_number = attrs.get('test_number') or getattr(self.instance, 'test_number', None)

        if request.user.role == 'teacher':
            if not hasattr(request.user, 'teacher_profile'):
                raise serializers.ValidationError('Teacher profile not found.')
            attrs['entered_by'] = request.user.teacher_profile
            entered_by = attrs['entered_by']

        if not student or not subject or not academic_year:
            return attrs

        if not period:
            raise serializers.ValidationError({'period': 'This field is required.'})

        if not entered_by:
            raise serializers.ValidationError({'entered_by': 'This field is required.'})

        if grade_type == Grade.GradeType.TEST:
            existing_numbers = set(
                Grade.objects.filter(
                    student=student,
                    subject=subject,
                    academic_year=academic_year,
                    period=period,
                    type=Grade.GradeType.TEST,
                )
                .exclude(pk=getattr(self.instance, 'pk', None))
                .values_list('test_number', flat=True)
            )
            if test_number is None:
                for candidate in Grade.TestNumber.values:
                    if candidate not in existing_numbers:
                        attrs['test_number'] = candidate
                        test_number = candidate
                        break
                else:
                    raise serializers.ValidationError('A maximum of three tests can be recorded for the same student, subject and academic year.')
            elif test_number not in Grade.TestNumber.values:
                raise serializers.ValidationError({'test_number': 'Test number must be 1, 2 or 3.'})
            else:
                attrs['test_number'] = test_number
        elif grade_type == Grade.GradeType.EXAM:
            attrs['test_number'] = None

        class_obj = student.current_class
        # Vérification: l'étudiant appartient à l'année académique donnée
        if student.academic_year_id != academic_year.id:
            raise serializers.ValidationError(
                'La note doit correspondre à l’année scolaire de l’étudiant.'
            )
        if entered_by.school_id != student.school_id:
            raise serializers.ValidationError('Teacher and student must be in the same school.')
        if request.user.role != 'superadmin' and student.school_id != request.user.school_id:
            raise serializers.ValidationError('Cross-school grade entry is not allowed.')
        if class_obj.academic_year_id != academic_year.id:
            raise serializers.ValidationError('Student class academic year does not match grade academic year.')

        structured_subject = attrs.get('structured_subject') or getattr(self.instance, 'structured_subject', None)
        assignment_exists = entered_by.teaching_assignments.filter(
            school_class=class_obj,
            academic_year=academic_year,
        ).filter(
            Q(structured_subject=structured_subject) if structured_subject else Q(subject=subject)
        ).exists()
        if not assignment_exists:
            raise serializers.ValidationError('Teacher is not assigned to this class/subject.')

        return attrs


class SubjectCoefficientSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubjectCoefficient
        fields = ['id', 'subject', 'level', 'academic_year', 'coefficient']


class AbsenceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    class_name = serializers.CharField(source='student.current_class.name', read_only=True)
    structured_subject_name = serializers.CharField(source='structured_subject.name', read_only=True, default=None)

    class Meta:
        model = Absence
        fields = ['id', 'student', 'student_name', 'class_name', 'date', 'recorded_by', 'is_justified', 'proof_document', 'structured_subject', 'structured_subject_name', 'created_at']
        read_only_fields = ['id', 'created_at', 'student_name', 'class_name', 'structured_subject_name']
        extra_kwargs = {
            'recorded_by': {'required': False, 'allow_null': True},
        }

    def validate(self, attrs):
        request = self.context['request']
        student = attrs.get('student') or getattr(self.instance, 'student', None)
        recorded_by = attrs.get('recorded_by') or getattr(self.instance, 'recorded_by', None)

        if request.user.role == 'supervisor':
            if not hasattr(request.user, 'supervisor_profile'):
                raise serializers.ValidationError('Supervisor profile not found.')
            attrs['recorded_by'] = request.user.supervisor_profile
            recorded_by = attrs['recorded_by']

        if student and request.user.role != 'superadmin' and student.school_id != request.user.school_id:
            raise serializers.ValidationError('Cross-school absence entry is not allowed.')

        if student and recorded_by and student.school_id != recorded_by.school_id:
            raise serializers.ValidationError('Supervisor and student must belong to the same school.')

        return attrs


class IncidentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Incident
        fields = ['id', 'student', 'recorded_by', 'title', 'description', 'severity', 'date', 'created_at']
        read_only_fields = ['id', 'created_at']
        extra_kwargs = {
            'recorded_by': {'required': False, 'allow_null': True},
        }

    def validate(self, attrs):
        request = self.context['request']
        student = attrs.get('student') or getattr(self.instance, 'student', None)
        recorded_by = attrs.get('recorded_by') or getattr(self.instance, 'recorded_by', None)

        if request.user.role == 'supervisor':
            if not hasattr(request.user, 'supervisor_profile'):
                raise serializers.ValidationError('Supervisor profile not found.')
            attrs['recorded_by'] = request.user.supervisor_profile
            recorded_by = attrs['recorded_by']

        if student and request.user.role != 'superadmin' and student.school_id != request.user.school_id:
            raise serializers.ValidationError('Cross-school incident entry is not allowed.')

        if student and recorded_by and student.school_id != recorded_by.school_id:
            raise serializers.ValidationError('Supervisor and student must belong to the same school.')

        return attrs


class ReportCardLineSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = ReportCardLine
        fields = [
            'id',
            'subject',
            'subject_name',
            'coefficient',
            'test_1',
            'test_2',
            'test_3',
            'exam',
            'test_average',
            'subject_average',
            'status',
        ]


class ReportCardSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    period_name = serializers.CharField(source='period.name', read_only=True)
    lines = ReportCardLineSerializer(many=True, read_only=True)

    class Meta:
        model = ReportCard
        fields = [
            'id',
            'student',
            'student_name',
            'academic_year',
            'period',
            'period_name',
            'school_class',
            'cycle',
            'level',
            'class_name',
            'general_average',
            'rank',
            'class_size',
            'absences_count',
            'status',
            'is_complete',
            'generated_at',
            'lines',
        ]


class UniversityReportCardLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = UniversityReportCardLine
        fields = [
            'id',
            'structured_subject',
            'subject_name',
            'coefficient',
            'devoir',
            'compos',
            'subject_average',
            'status',
        ]


class UniversityReportCardModuleSerializer(serializers.ModelSerializer):
    lines = UniversityReportCardLineSerializer(many=True, read_only=True)

    class Meta:
        model = UniversityReportCardModule
        fields = [
            'id',
            'module',
            'module_name',
            'module_average',
            'status',
            'lines',
        ]


class UniversityReportCardSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    period_name = serializers.CharField(source='period.name', read_only=True)
    modules = UniversityReportCardModuleSerializer(many=True, read_only=True)

    class Meta:
        model = UniversityReportCard
        fields = [
            'id',
            'student',
            'student_name',
            'academic_year',
            'period',
            'period_name',
            'school_class',
            'department_name',
            'specialty_name',
            'cycle_name',
            'level_name',
            'class_name',
            'general_average',
            'rank',
            'class_size',
            'status',
            'is_complete',
            'generated_at',
            'modules',
        ]
