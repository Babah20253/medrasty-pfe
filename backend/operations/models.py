from django.db import models
from django.db.models import Q


class AcademicStatus(models.TextChoices):
	VALID = 'valid', 'Valide'
	RATTRAPAGE = 'rattrapage', 'Rattrapage'
	AJOURNEE = 'ajournee', 'Ajournee'


class Grade(models.Model):
	class GradeType(models.TextChoices):
		TEST = 'test', 'Test'
		EXAM = 'exam', 'Exam'

	class TestNumber(models.IntegerChoices):
		FIRST = 1, 'Test 1'
		SECOND = 2, 'Test 2'
		THIRD = 3, 'Test 3'

	student = models.ForeignKey('academics.Student', on_delete=models.CASCADE, related_name='grades')
	subject = models.ForeignKey('academics.Subject', on_delete=models.PROTECT, related_name='grades')
	structured_subject = models.ForeignKey(
		'academics.StructuredSubject',
		on_delete=models.PROTECT,
		related_name='grades',
		blank=True,
		null=True,
	)
	academic_year = models.ForeignKey('academics.AcademicYear', on_delete=models.PROTECT, related_name='grades')
	period = models.ForeignKey('academics.LevelPeriod', on_delete=models.PROTECT, related_name='grades', blank=True, null=True)
	type = models.CharField(max_length=10, choices=GradeType.choices)
	test_number = models.PositiveSmallIntegerField(blank=True, null=True)
	value = models.DecimalField(max_digits=5, decimal_places=2)
	entered_by = models.ForeignKey('accounts.TeacherProfile', on_delete=models.PROTECT, related_name='entered_grades')
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'grades'
		constraints = [
			models.UniqueConstraint(
				fields=['student', 'subject', 'academic_year', 'period', 'test_number'],
				condition=Q(type='test'),
				name='unique_test_number_per_student_subject_year_period',
			),
			models.UniqueConstraint(
				fields=['student', 'subject', 'academic_year', 'period'],
				condition=Q(type='exam'),
				name='unique_exam_per_student_subject_year_period',
			)
		]


class SubjectCoefficient(models.Model):
	subject = models.ForeignKey('academics.Subject', on_delete=models.CASCADE, related_name='coefficients')
	level = models.ForeignKey('academics.Level', on_delete=models.CASCADE, related_name='subject_coefficients')
	academic_year = models.ForeignKey('academics.AcademicYear', on_delete=models.CASCADE, related_name='subject_coefficients', null=True, blank=True)
	coefficient = models.DecimalField(max_digits=5, decimal_places=2)

	class Meta:
		db_table = 'subject_coefficients'
		constraints = [
			models.UniqueConstraint(
				fields=['subject', 'level', 'academic_year'],
				name='unique_subject_coefficient_per_level_year',
			)
		]


class Absence(models.Model):
	student = models.ForeignKey('academics.Student', on_delete=models.CASCADE, related_name='absences')
	date = models.DateField()
	recorded_by = models.ForeignKey('accounts.SupervisorProfile', on_delete=models.PROTECT, related_name='recorded_absences')
	is_justified = models.BooleanField(default=False)
	proof_document = models.FileField(upload_to='absences/proofs/', blank=True, null=True)
	structured_subject = models.ForeignKey('academics.StructuredSubject', on_delete=models.PROTECT, related_name='absences', blank=True, null=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'absences'
		constraints = [
			models.UniqueConstraint(
				fields=['student', 'date'],
				condition=Q(structured_subject__isnull=True),
				name='unique_absence_per_student_date_no_subject',
			),
			models.UniqueConstraint(
				fields=['student', 'date', 'structured_subject'],
				condition=Q(structured_subject__isnull=False),
				name='unique_absence_per_student_date_subject',
			),
		]


class Incident(models.Model):
	class Severity(models.TextChoices):
		LOW = 'low', 'Low'
		MEDIUM = 'medium', 'Medium'
		HIGH = 'high', 'High'

	student = models.ForeignKey('academics.Student', on_delete=models.CASCADE, related_name='incidents')
	recorded_by = models.ForeignKey('accounts.SupervisorProfile', on_delete=models.PROTECT, related_name='recorded_incidents')
	title = models.CharField(max_length=255)
	description = models.TextField()
	severity = models.CharField(max_length=10, choices=Severity.choices)
	date = models.DateField()
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'incidents'


class ReportCard(models.Model):
	student = models.ForeignKey('academics.Student', on_delete=models.CASCADE, related_name='report_cards')
	academic_year = models.ForeignKey('academics.AcademicYear', on_delete=models.PROTECT, related_name='report_cards')
	period = models.ForeignKey('academics.LevelPeriod', on_delete=models.PROTECT, related_name='report_cards')
	school_class = models.ForeignKey('academics.SchoolClass', on_delete=models.PROTECT, related_name='report_cards')
	cycle = models.CharField(max_length=100)
	level = models.CharField(max_length=100)
	class_name = models.CharField(max_length=100)
	general_average = models.DecimalField(max_digits=5, decimal_places=2)
	rank = models.PositiveIntegerField(null=True, blank=True)
	class_size = models.PositiveIntegerField(null=True, blank=True)
	absences_count = models.PositiveIntegerField(default=0)
	status = models.CharField(max_length=20, choices=AcademicStatus.choices, default=AcademicStatus.VALID)
	is_complete = models.BooleanField(default=False)
	generated_at = models.DateTimeField(auto_now=True)

	class Meta:
		db_table = 'report_cards'
		constraints = [
			models.UniqueConstraint(
				fields=['student', 'academic_year', 'period'],
				name='unique_report_card_per_student_year_period',
			)
		]


class ReportCardLine(models.Model):
	report_card = models.ForeignKey(ReportCard, on_delete=models.CASCADE, related_name='lines')
	subject = models.ForeignKey('academics.Subject', on_delete=models.PROTECT, related_name='report_card_lines')
	coefficient = models.DecimalField(max_digits=5, decimal_places=2)
	test_1 = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	test_2 = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	test_3 = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	exam = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	test_average = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	subject_average = models.DecimalField(max_digits=5, decimal_places=2)
	status = models.CharField(max_length=20, choices=AcademicStatus.choices, default=AcademicStatus.VALID)

	class Meta:
		db_table = 'report_card_lines'
		constraints = [
			models.UniqueConstraint(
				fields=['report_card', 'subject'],
				name='unique_report_card_line_per_subject',
			)
		]


# ─── Relevé de notes Université ──────────────────────────────────────────────

class UniversityReportCard(models.Model):
	"""
	Relevé de notes d'un étudiant universitaire pour un semestre donné.
	Contient les informations d'identité (département, spécialité, cycle, niveau, classe)
	et la moyenne générale calculée après complétion de toutes les matières.
	"""
	student = models.ForeignKey('academics.Student', on_delete=models.CASCADE, related_name='university_report_cards')
	academic_year = models.ForeignKey('academics.AcademicYear', on_delete=models.PROTECT, related_name='university_report_cards')
	period = models.ForeignKey('academics.LevelPeriod', on_delete=models.PROTECT, related_name='university_report_cards')
	school_class = models.ForeignKey('academics.SchoolClass', on_delete=models.PROTECT, related_name='university_report_cards')
	# Snapshots d'identité au moment de génération
	department_name = models.CharField(max_length=120, blank=True)
	specialty_name = models.CharField(max_length=120, blank=True)
	cycle_name = models.CharField(max_length=120, blank=True)
	level_name = models.CharField(max_length=120, blank=True)
	class_name = models.CharField(max_length=100)
	general_average = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	rank = models.PositiveIntegerField(null=True, blank=True)
	class_size = models.PositiveIntegerField(null=True, blank=True)
	status = models.CharField(max_length=20, choices=AcademicStatus.choices, default=AcademicStatus.VALID)
	is_complete = models.BooleanField(default=False)
	generated_at = models.DateTimeField(auto_now=True)

	class Meta:
		db_table = 'university_report_cards'
		constraints = [
			models.UniqueConstraint(
				fields=['student', 'academic_year', 'period'],
				name='unique_university_report_card_per_student_year_period',
			)
		]


class UniversityReportCardModule(models.Model):
	"""
	Un module du relevé (ex: Module Mathématiques) contenant plusieurs matières.
	Stocke la moyenne pondérée du module.
	"""
	report_card = models.ForeignKey(UniversityReportCard, on_delete=models.CASCADE, related_name='modules')
	module = models.ForeignKey('academics.AcademicModule', on_delete=models.PROTECT, related_name='report_card_modules', null=True, blank=True)
	module_name = models.CharField(max_length=120)
	module_average = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	status = models.CharField(max_length=20, choices=AcademicStatus.choices, default=AcademicStatus.VALID)

	class Meta:
		db_table = 'university_report_card_modules'


class UniversityReportCardLine(models.Model):
	"""
	Une matière dans un module du relevé.
	Contient le devoir (test_1), la compos (exam) et la moyenne matière.
	"""
	module = models.ForeignKey(UniversityReportCardModule, on_delete=models.CASCADE, related_name='lines')
	structured_subject = models.ForeignKey(
		'academics.StructuredSubject',
		on_delete=models.PROTECT,
		related_name='university_report_card_lines',
		null=True,
		blank=True,
	)
	subject_name = models.CharField(max_length=120)
	coefficient = models.DecimalField(max_digits=5, decimal_places=2)
	devoir = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	compos = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	subject_average = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
	status = models.CharField(max_length=20, choices=AcademicStatus.choices, default=AcademicStatus.VALID)

	class Meta:
		db_table = 'university_report_card_lines'
