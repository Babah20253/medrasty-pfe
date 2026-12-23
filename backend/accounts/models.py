from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.core.exceptions import ValidationError
from django.db import models


class UserManager(BaseUserManager):
	def create_user(self, phone, password=None, **extra_fields):
		if not phone:
			raise ValueError('Phone is required.')
		user = self.model(phone=phone, **extra_fields)
		user.set_password(password)
		user.save(using=self._db)
		return user

	def create_superuser(self, phone, password=None, **extra_fields):
		extra_fields.setdefault('role', User.Role.SUPERADMIN)
		extra_fields.setdefault('is_staff', True)
		extra_fields.setdefault('is_superuser', True)

		if extra_fields.get('role') != User.Role.SUPERADMIN:
			raise ValueError('Superuser must have role=superadmin.')
		return self.create_user(phone, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
	class Role(models.TextChoices):
		SUPERADMIN = 'superadmin', 'Super Admin'
		DIRECTOR = 'director', 'Director'
		SECRETARY = 'secretary', 'Secretary'
		TEACHER = 'teacher', 'Teacher'
		SUPERVISOR = 'supervisor', 'Supervisor'
		PARENT = 'parent', 'Parent'

	phone = models.CharField(max_length=20, unique=True)
	full_name = models.CharField(max_length=255, blank=True)
	profile_photo = models.ImageField(upload_to='profiles/', blank=True, null=True)
	role = models.CharField(max_length=20, choices=Role.choices)
	is_active = models.BooleanField(default=True)
	is_staff = models.BooleanField(default=False)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	objects = UserManager()

	USERNAME_FIELD = 'phone'
	REQUIRED_FIELDS = []

	class Meta:
		db_table = 'users'

	def __str__(self):
		return f'{self.phone} ({self.role})'

	@property
	def school_id(self):
		if self.role == User.Role.SUPERADMIN:
			return None
		profile_map = {
			User.Role.DIRECTOR: 'director_profile',
			User.Role.SECRETARY: 'secretary_profile',
			User.Role.TEACHER: 'teacher_profile',
			User.Role.SUPERVISOR: 'supervisor_profile',
			User.Role.PARENT: 'parent_profile',
		}
		profile_attr = profile_map.get(self.role)
		profile = getattr(self, profile_attr, None) if profile_attr else None
		return profile.school_id if profile else None


class SuperAdminProfile(models.Model):
	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='superadmin_profile')

	class Meta:
		db_table = 'superadmin_profiles'

	def clean(self):
		if SuperAdminProfile.objects.exclude(pk=self.pk).exists():
			raise ValidationError('Only one SuperAdmin profile is allowed in the system.')

	def save(self, *args, **kwargs):
		self.full_clean()
		super().save(*args, **kwargs)


class DirectorProfile(models.Model):
	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='director_profile')
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='directors')

	class Meta:
		db_table = 'director_profiles'
		constraints = [
			# Un seul directeur actif par école
			models.UniqueConstraint(
				fields=['school'],
				name='unique_director_per_school',
			)
		]


class SecretaryProfile(models.Model):
	class ScopeType(models.TextChoices):
		GENERAL = 'general', 'Général'
		SPECIALIZED = 'specialized', 'Spécialisé'

	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='secretary_profile')
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='secretaries')
	scope_type = models.CharField(max_length=20, choices=ScopeType.choices, default=ScopeType.GENERAL)
	# École : périmètre par cycle (StudyCycle FK)
	study_cycle = models.ForeignKey(
		'academics.StudyCycle', null=True, blank=True,
		on_delete=models.SET_NULL, related_name='secretary_profiles',
	)
	school_cycle = models.CharField(max_length=20, blank=True, null=True)
	# Université : périmètre par département ou spécialité
	department = models.ForeignKey(
		'academics.UniversityDepartment', null=True, blank=True,
		on_delete=models.SET_NULL, related_name='secretary_profiles',
	)
	specialty = models.ForeignKey(
		'academics.DepartmentSpecialty', null=True, blank=True,
		on_delete=models.SET_NULL, related_name='secretary_profiles',
	)

	class Meta:
		db_table = 'secretary_profiles'

	@property
	def is_general(self):
		return self.scope_type == self.ScopeType.GENERAL

	def get_class_scope_filter(self):
		"""Retourne un dict de filtres à appliquer sur SchoolClass pour limiter au périmètre."""
		if self.is_general:
			return {}
		if self.specialty_id:
			return {'specialty_id': self.specialty_id}
		if self.department_id:
			return {'department_id': self.department_id}
		if self.study_cycle_id:
			return {'cycle_id': self.study_cycle_id}
		if self.school_cycle:
			return {'level__school_cycle': self.school_cycle}
		return {}

	def get_scope_display(self):
		if self.is_general:
			return 'Général'
		if self.specialty:
			return f'Spécialité : {self.specialty.name}'
		if self.department:
			return f'Département : {self.department.name}'
		if self.study_cycle:
			return f'Cycle : {self.study_cycle.name}'
		if self.school_cycle:
			return f'Cycle : {self.school_cycle}'
		return 'Spécialisé'


class TeacherProfile(models.Model):
	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='teacher_profile')
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='teachers')

	class Meta:
		db_table = 'teacher_profiles'


class SupervisorProfile(models.Model):
	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='supervisor_profile')
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='supervisors')

	class Meta:
		db_table = 'supervisor_profiles'


class ParentProfile(models.Model):
	user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='parent_profile')
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='parents')

	class Meta:
		db_table = 'parent_profiles'
