from rest_framework import serializers

from enrollment.models import (
	EnrollmentForm,
	EnrollmentFormField,
	EnrollmentLink,
	EnrollmentRequest,
	EnrollmentRequestDocument,
)


class EnrollmentFormFieldSerializer(serializers.ModelSerializer):
	field_key_display = serializers.CharField(source='get_field_key_display', read_only=True)

	class Meta:
		model = EnrollmentFormField
		fields = ['id', 'field_key', 'field_key_display', 'label', 'is_required', 'order']


class EnrollmentFormSerializer(serializers.ModelSerializer):
	fields = EnrollmentFormFieldSerializer(many=True, read_only=True)
	school_name = serializers.CharField(source='school.name', read_only=True)
	school_code = serializers.CharField(source='school.code', read_only=True)
	enrollment_link = serializers.SerializerMethodField()

	class Meta:
		model = EnrollmentForm
		fields = ['id', 'school', 'school_name', 'school_code', 'is_active', 'enrollment_link', 'fields', 'created_at', 'updated_at']
		read_only_fields = ['id', 'school', 'created_at', 'updated_at']

	def get_enrollment_link(self, obj):
		return f"/enroll/{obj.school.code}"


class EnrollmentRequestDocumentSerializer(serializers.ModelSerializer):
	class Meta:
		model = EnrollmentRequestDocument
		fields = ['id', 'label', 'file', 'uploaded_at']
		read_only_fields = ['id', 'uploaded_at']


class EnrollmentRequestSerializer(serializers.ModelSerializer):
	documents = EnrollmentRequestDocumentSerializer(many=True, read_only=True)
	status_display = serializers.CharField(source='get_status_display', read_only=True)
	approved_by_name = serializers.CharField(source='approved_by.full_name', read_only=True, default='')

	class Meta:
		model = EnrollmentRequest
		fields = [
			'id', 'school', 'status', 'status_display',
			'full_name', 'gender', 'birth_date', 'nni', 'photo',
			'parent_name', 'parent_phone', 'notes',
			'approved_by', 'approved_by_name', 'approved_at',
			'student', 'submitted_at', 'documents',
		]
		read_only_fields = ['id', 'school', 'status', 'approved_by', 'approved_at', 'student', 'submitted_at']


class EnrollmentLinkSerializer(serializers.ModelSerializer):
	scope = serializers.SerializerMethodField()
	school_cycle_display = serializers.SerializerMethodField()
	department_name = serializers.CharField(source='department.name', read_only=True, default=None)
	specialty_name = serializers.CharField(source='specialty.name', read_only=True, default=None)
	level_name = serializers.CharField(source='level.name', read_only=True, default=None)
	class_name = serializers.CharField(source='school_class.name', read_only=True, default=None)

	class Meta:
		model = EnrollmentLink
		fields = [
			'id', 'token', 'is_active', 'scope',
			'school_cycle', 'school_cycle_display',
			'department_name', 'specialty_name',
			'level_name', 'class_name',
			'created_at',
		]
		read_only_fields = ['id', 'token', 'created_at']

	def get_scope(self, obj):
		if obj.specialty_id:
			return 'specialty'
		if obj.department_id:
			return 'department'
		if obj.school_cycle:
			return 'cycle'
		if obj.level_id:
			return 'level'
		if obj.school_class_id:
			return 'class'
		return 'all'

	def get_school_cycle_display(self, obj):
		mapping = {'primary': 'Primaire', 'college': 'Collège', 'high_school': 'Lycée'}
		return mapping.get(obj.school_cycle) if obj.school_cycle else None


class PublicEnrollmentSubmitSerializer(serializers.ModelSerializer):
	documents = serializers.ListField(
		child=serializers.FileField(),
		write_only=True,
		required=False,
	)
	document_labels = serializers.ListField(
		child=serializers.CharField(),
		write_only=True,
		required=False,
	)

	class Meta:
		model = EnrollmentRequest
		fields = [
			'full_name', 'gender', 'birth_date', 'nni', 'photo',
			'parent_name', 'parent_phone', 'notes',
			'documents', 'document_labels',
		]
