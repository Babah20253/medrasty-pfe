import uuid
from django.db import models


class EnrollmentForm(models.Model):
	school = models.OneToOneField(
		'schools.School',
		on_delete=models.CASCADE,
		related_name='enrollment_form',
	)
	is_active = models.BooleanField(default=False)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		db_table = 'enrollment_forms'


class EnrollmentFormField(models.Model):
	class FieldKey(models.TextChoices):
		FULL_NAME = 'full_name', 'Nom complet'
		GENDER = 'gender', 'Genre'
		BIRTH_DATE = 'birth_date', 'Date de naissance'
		PHOTO = 'photo', 'Photo'
		NNI = 'nni', 'Numéro National d\'Identité'
		PARENT_NAME = 'parent_name', 'Nom du parent'
		PARENT_PHONE = 'parent_phone', 'Téléphone du parent'
		DOCUMENT = 'document', 'Document (pièce jointe)'

	form = models.ForeignKey(EnrollmentForm, on_delete=models.CASCADE, related_name='fields')
	field_key = models.CharField(max_length=30, choices=FieldKey.choices)
	label = models.CharField(max_length=255)
	is_required = models.BooleanField(default=True)
	order = models.PositiveIntegerField(default=0)

	class Meta:
		db_table = 'enrollment_form_fields'
		ordering = ['order']
		constraints = [
			models.UniqueConstraint(fields=['form', 'field_key'], name='unique_field_per_form'),
		]


class EnrollmentLink(models.Model):
	"""Lien d'inscription scopé créé par un secrétaire."""
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='enrollment_links')
	created_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, related_name='enrollment_links')
	token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
	is_active = models.BooleanField(default=True)

	# Scope école
	school_cycle = models.CharField(max_length=20, blank=True, null=True)
	level = models.ForeignKey('academics.Level', null=True, blank=True, on_delete=models.SET_NULL, related_name='enrollment_links')

	# Scope université
	department = models.ForeignKey('academics.UniversityDepartment', null=True, blank=True, on_delete=models.SET_NULL, related_name='enrollment_links')
	specialty = models.ForeignKey('academics.DepartmentSpecialty', null=True, blank=True, on_delete=models.SET_NULL, related_name='enrollment_links')
	cycle_level = models.ForeignKey('academics.CycleLevel', null=True, blank=True, on_delete=models.SET_NULL, related_name='enrollment_links')

	# Scope commun
	school_class = models.ForeignKey('academics.SchoolClass', null=True, blank=True, on_delete=models.SET_NULL, related_name='enrollment_links')

	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'enrollment_links'
		ordering = ['-created_at']

	@property
	def public_url(self):
		return f'/api/enrollment/public/{self.token}/'


class EnrollmentRequest(models.Model):
	class Status(models.TextChoices):
		PENDING = 'pending', 'En attente'
		APPROVED = 'approved', 'Approuvé'
		REJECTED = 'rejected', 'Rejeté'

	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='enrollment_requests')
	status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
	full_name = models.CharField(max_length=255)
	gender = models.CharField(max_length=10, blank=True, default='')
	birth_date = models.DateField(null=True, blank=True)
	nni = models.CharField(max_length=50, blank=True, default='')
	photo = models.ImageField(upload_to='enrollment/photos/', blank=True, null=True)
	parent_name = models.CharField(max_length=255, blank=True, default='')
	parent_phone = models.CharField(max_length=20, blank=True, default='')
	notes = models.TextField(blank=True, default='')
	approved_by = models.ForeignKey(
		'accounts.User',
		on_delete=models.SET_NULL,
		null=True, blank=True,
		related_name='approved_enrollments',
	)
	approved_at = models.DateTimeField(null=True, blank=True)
	student = models.OneToOneField(
		'academics.Student',
		on_delete=models.SET_NULL,
		null=True, blank=True,
		related_name='enrollment_request',
	)
	submitted_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'enrollment_requests'
		ordering = ['-submitted_at']


class EnrollmentRequestDocument(models.Model):
	request = models.ForeignKey(EnrollmentRequest, on_delete=models.CASCADE, related_name='documents')
	label = models.CharField(max_length=255)
	file = models.FileField(upload_to='enrollment/documents/')
	uploaded_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'enrollment_request_documents'
