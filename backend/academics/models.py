from django.db import models
from django.db.models import Q
from django.db.models.signals import post_save
from django.dispatch import receiver


class AcademicYear(models.Model):
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='academic_years')
	name = models.CharField(max_length=20)
	start_date = models.DateField()
	end_date = models.DateField()
	is_active = models.BooleanField(default=False)

	class Meta:
		db_table = 'academic_years'
		constraints = [
			# Une seule année active par école
			models.UniqueConstraint(
				fields=['school'],
				condition=Q(is_active=True),
				name='unique_active_academic_year_per_school',
			),
			# Nom d'année unique par école (ex: 2025/2026)
			models.UniqueConstraint(
				fields=['school', 'name'],
				name='unique_academic_year_name_per_school',
			),
		]


class Level(models.Model):
	class SchoolCycle(models.TextChoices):
		PRIMARY = 'primary', 'Primary'
		COLLEGE = 'college', 'College'
		HIGH_SCHOOL = 'high_school', 'High School'
		UNIVERSITY = 'university', 'University'

	name = models.CharField(max_length=100)
	order = models.PositiveIntegerField()
	school_cycle = models.CharField(max_length=20, choices=SchoolCycle.choices, blank=True, default='')

	class Meta:
		db_table = 'levels'


class SchoolClass(models.Model):
	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='classes')
	level = models.ForeignKey(Level, on_delete=models.PROTECT, related_name='classes', blank=True, null=True)
	academic_year = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='classes')
	department = models.ForeignKey('academics.UniversityDepartment', on_delete=models.PROTECT, related_name='classes', blank=True, null=True)
	specialty = models.ForeignKey('academics.DepartmentSpecialty', on_delete=models.PROTECT, related_name='classes', blank=True, null=True)
	cycle = models.ForeignKey('academics.StudyCycle', on_delete=models.PROTECT, related_name='classes', blank=True, null=True)
	cycle_level = models.ForeignKey('academics.CycleLevel', on_delete=models.PROTECT, related_name='classes', blank=True, null=True)
	name = models.CharField(max_length=50)
	capacity = models.PositiveIntegerField(blank=True, null=True)
	is_active = models.BooleanField(default=True)

	class Meta:
		db_table = 'classes'
		constraints = [
			models.UniqueConstraint(
				fields=['school', 'level', 'name', 'academic_year'],
				name='unique_class_per_school_level_name_year',
			)
		]


class Subject(models.Model):
	name = models.CharField(max_length=100)
	is_active = models.BooleanField(default=True)

	class Meta:
		db_table = 'subjects'


class Student(models.Model):
	class StudentType(models.TextChoices):
		SCHOOL_STUDENT = 'eleve_ecole', 'Eleve Ecole'
		UNIVERSITY_STUDENT = 'etudiant_universite', 'Etudiant Universite'

	class Status(models.TextChoices):
		ACTIVE = 'active', 'Active'
		TRANSFERRED = 'transferred', 'Transferred'
		GRADUATED = 'graduated', 'Graduated'

	class Gender(models.TextChoices):
		MALE = 'male', 'Male'
		FEMALE = 'female', 'Female'

	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='students')
	parent = models.ForeignKey('accounts.ParentProfile', on_delete=models.PROTECT, related_name='students')
	current_class = models.ForeignKey(SchoolClass, on_delete=models.PROTECT, related_name='students')
	academic_year = models.ForeignKey(AcademicYear, on_delete=models.PROTECT, related_name='students')
	specialty = models.ForeignKey('academics.DepartmentSpecialty', on_delete=models.PROTECT, related_name='students', blank=True, null=True)
	full_name = models.CharField(max_length=255)
	gender = models.CharField(max_length=10, choices=Gender.choices)
	birth_date = models.DateField()
	nni = models.CharField(max_length=50, blank=True, default='')
	profile_photo = models.ImageField(upload_to='students/photos/', blank=True, null=True)
	registration_number = models.CharField(max_length=100, blank=True, default='')
	call_number = models.PositiveIntegerField(blank=True, null=True)
	student_type = models.CharField(
		max_length=30,
		choices=StudentType.choices,
		default=StudentType.SCHOOL_STUDENT,
	)
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
	is_active = models.BooleanField(default=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'students'
		constraints = [
			models.UniqueConstraint(
				fields=['school', 'registration_number'],
				condition=~Q(registration_number=''),
				name='unique_registration_per_school',
			),
			models.UniqueConstraint(
				fields=['current_class', 'academic_year', 'call_number'],
				condition=Q(call_number__isnull=False),
				name='unique_call_number_per_class_year',
			),
		]


class StudentDocument(models.Model):
	class DocumentType(models.TextChoices):
		BIRTH_CERTIFICATE = 'acte_naissance', 'Acte de naissance'
		SCHOOL_CERTIFICATE = 'certificat_scolarite', 'Certificat de scolarité'
		ID_CARD = 'carte_identite', 'Carte d\'identité'
		MEDICAL_CERTIFICATE = 'certificat_medical', 'Certificat médical'
		PHOTO = 'photo', 'Photo'
		OTHER = 'other', 'Autre'

	student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='documents')
	document_type = models.CharField(max_length=30, choices=DocumentType.choices)
	label = models.CharField(max_length=255, blank=True, default='')
	file = models.FileField(upload_to='students/documents/')
	uploaded_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'student_documents'


class TeachingAssignment(models.Model):
	teacher = models.ForeignKey('accounts.TeacherProfile', on_delete=models.CASCADE, related_name='teaching_assignments')
	school_class = models.ForeignKey(SchoolClass, on_delete=models.CASCADE, related_name='teaching_assignments')
	subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='teaching_assignments', null=True, blank=True)
	structured_subject = models.ForeignKey('StructuredSubject', on_delete=models.CASCADE, related_name='teaching_assignments', null=True, blank=True)
	academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE, related_name='teaching_assignments')

	class Meta:
		db_table = 'teaching_assignments'
		constraints = [
			models.UniqueConstraint(
				fields=['teacher', 'school_class', 'subject', 'academic_year'],
				condition=Q(structured_subject__isnull=True),
				name='unique_school_teaching_assignment',
			),
			models.UniqueConstraint(
				fields=['teacher', 'school_class', 'structured_subject', 'academic_year'],
				condition=Q(subject__isnull=True),
				name='unique_university_teaching_assignment',
			),
		]


class ClassChangeRequest(models.Model):
	class Status(models.TextChoices):
		PENDING = 'pending', 'Pending'
		APPROVED = 'approved', 'Approved'
		REJECTED = 'rejected', 'Rejected'

	student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='class_change_requests')
	from_class = models.ForeignKey(SchoolClass, on_delete=models.PROTECT, related_name='class_changes_from')
	to_class = models.ForeignKey(SchoolClass, on_delete=models.PROTECT, related_name='class_changes_to')
	requested_by = models.ForeignKey('accounts.SecretaryProfile', on_delete=models.PROTECT, related_name='class_change_requests')
	approved_by = models.ForeignKey(
		'accounts.DirectorProfile',
		on_delete=models.PROTECT,
		related_name='approved_class_changes',
		blank=True,
		null=True,
	)
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
	reason = models.TextField(blank=True)
	created_at = models.DateTimeField(auto_now_add=True)
	decided_at = models.DateTimeField(blank=True, null=True)

	class Meta:
		db_table = 'class_change_requests'


class SpecialtyChangeRequest(models.Model):
	class Status(models.TextChoices):
		PENDING = 'pending', 'Pending'
		APPROVED = 'approved', 'Approved'
		REJECTED = 'rejected', 'Rejected'

	student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='specialty_change_requests')
	from_specialty = models.ForeignKey('academics.DepartmentSpecialty', on_delete=models.PROTECT, related_name='specialty_changes_from')
	to_specialty = models.ForeignKey('academics.DepartmentSpecialty', on_delete=models.PROTECT, related_name='specialty_changes_to')
	requested_by = models.ForeignKey('accounts.SecretaryProfile', on_delete=models.PROTECT, related_name='specialty_change_requests')
	approved_by = models.ForeignKey(
		'accounts.DirectorProfile',
		on_delete=models.PROTECT,
		related_name='approved_specialty_changes',
		blank=True,
		null=True,
	)
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
	reason = models.TextField(blank=True)
	created_at = models.DateTimeField(auto_now_add=True)
	decided_at = models.DateTimeField(blank=True, null=True)

	class Meta:
		db_table = 'specialty_change_requests'


class StudyCycle(models.Model):
	class InstitutionType(models.TextChoices):
		SCHOOL = 'school', 'School'
		UNIVERSITY = 'university', 'University'

	name = models.CharField(max_length=100, unique=True)
	institution_type = models.CharField(
		max_length=20,
		choices=InstitutionType.choices,
		default=InstitutionType.SCHOOL,
	)
	order = models.PositiveIntegerField(default=1)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'study_cycles'

	def __str__(self):
		return self.name


class CycleLevel(models.Model):
	cycle = models.ForeignKey(StudyCycle, on_delete=models.CASCADE, related_name='cycle_levels')
	name = models.CharField(max_length=100)
	order = models.PositiveIntegerField(default=1)

	class Meta:
		db_table = 'cycle_levels'
		constraints = [
			models.UniqueConstraint(fields=['cycle', 'name'], name='unique_level_name_per_cycle'),
		]
		ordering = ['cycle_id', 'order', 'id']

	def __str__(self):
		return f'{self.cycle.name} - {self.name}'


class LevelPeriod(models.Model):
	class PeriodType(models.TextChoices):
		SEMESTER = 'semester', 'Semester'
		TRIMESTER = 'trimester', 'Trimester'

	level = models.ForeignKey(CycleLevel, on_delete=models.CASCADE, related_name='periods')
	period_type = models.CharField(max_length=20, choices=PeriodType.choices)
	name = models.CharField(max_length=20)
	order = models.PositiveIntegerField(default=1)

	class Meta:
		db_table = 'level_periods'
		constraints = [
			models.UniqueConstraint(fields=['level', 'name'], name='unique_period_name_per_level'),
		]
		ordering = ['level_id', 'order', 'id']

	def __str__(self):
		return f'{self.level.name} - {self.name}'


class UniversityDepartment(models.Model):
	university = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='departments')
	name = models.CharField(max_length=120)

	class Meta:
		db_table = 'university_departments'
		constraints = [
			models.UniqueConstraint(fields=['university', 'name'], name='unique_department_name_per_university'),
		]

	def __str__(self):
		return f'{self.university.name} - {self.name}'


class DepartmentSpecialty(models.Model):
	department = models.ForeignKey(UniversityDepartment, on_delete=models.CASCADE, related_name='specialties')
	name = models.CharField(max_length=120)

	class Meta:
		db_table = 'department_specialties'
		constraints = [
			models.UniqueConstraint(fields=['department', 'name'], name='unique_specialty_name_per_department'),
		]

	def __str__(self):
		return f'{self.department.name} - {self.name}'


class AcademicModule(models.Model):
	specialty = models.ForeignKey(DepartmentSpecialty, on_delete=models.CASCADE, related_name='modules')
	level = models.ForeignKey(CycleLevel, on_delete=models.PROTECT, related_name='modules')
	period = models.ForeignKey(LevelPeriod, on_delete=models.PROTECT, related_name='modules')
	name = models.CharField(max_length=120)

	class Meta:
		db_table = 'academic_modules'
		constraints = [
			models.UniqueConstraint(
				fields=['specialty', 'level', 'period', 'name'],
				name='unique_module_name_per_specialty_level_period',
			),
		]

	def __str__(self):
		return self.name


class StructuredSubject(models.Model):
	class StructureMode(models.TextChoices):
		UNIVERSITY = 'university', 'University'
		SCHOOL = 'school', 'School'

	mode = models.CharField(max_length=20, choices=StructureMode.choices)
	cycle = models.ForeignKey(StudyCycle, on_delete=models.PROTECT, related_name='structured_subjects')
	level = models.ForeignKey(CycleLevel, on_delete=models.PROTECT, related_name='structured_subjects')
	period = models.ForeignKey(LevelPeriod, on_delete=models.PROTECT, related_name='structured_subjects', blank=True, null=True)
	university = models.ForeignKey('schools.School', on_delete=models.PROTECT, related_name='structured_subjects', blank=True, null=True)
	department = models.ForeignKey(UniversityDepartment, on_delete=models.PROTECT, related_name='structured_subjects', blank=True, null=True)
	specialty = models.ForeignKey(DepartmentSpecialty, on_delete=models.PROTECT, related_name='structured_subjects', blank=True, null=True)
	module = models.ForeignKey(AcademicModule, on_delete=models.PROTECT, related_name='subjects', blank=True, null=True)
	name = models.CharField(max_length=120)
	coefficient = models.DecimalField(max_digits=5, decimal_places=2)
	is_active = models.BooleanField(default=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'structured_subjects'
		constraints = [
			models.UniqueConstraint(
				fields=['mode', 'cycle', 'level', 'period', 'module', 'name'],
				name='unique_structured_subject_scope',
			),
		]

	def __str__(self):
		return self.name


@receiver(post_save, sender=CycleLevel)
def create_periods_for_cycle_level(sender, instance, created, **kwargs):
    if not created or kwargs.get('raw'):  # raw : import loaddata
        return

    if instance.cycle.institution_type == StudyCycle.InstitutionType.SCHOOL:
        LevelPeriod.objects.bulk_create([
            LevelPeriod(level=instance, period_type=LevelPeriod.PeriodType.TRIMESTER, name='Trimestre 1', order=1),
            LevelPeriod(level=instance, period_type=LevelPeriod.PeriodType.TRIMESTER, name='Trimestre 2', order=2),
            LevelPeriod(level=instance, period_type=LevelPeriod.PeriodType.TRIMESTER, name='Trimestre 3', order=3),
        ])

    elif instance.cycle.institution_type == StudyCycle.InstitutionType.UNIVERSITY:
        s1 = (instance.order * 2) - 1
        s2 = instance.order * 2
        LevelPeriod.objects.bulk_create([
            LevelPeriod(level=instance, period_type=LevelPeriod.PeriodType.SEMESTER, name=f'Semestre {s1}', order=1),
            LevelPeriod(level=instance, period_type=LevelPeriod.PeriodType.SEMESTER, name=f'Semestre {s2}', order=2),
        ])
