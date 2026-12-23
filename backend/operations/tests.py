from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from academics.models import AcademicModule, AcademicYear, CycleLevel, DepartmentSpecialty, Level, LevelPeriod, SchoolClass, Student, StructuredSubject, StudyCycle, Subject, TeachingAssignment, UniversityDepartment
from accounts.models import ParentProfile, TeacherProfile, User
from operations.models import Grade, ReportCard, SubjectCoefficient, UniversityReportCard
from schools.models import School


class GradeTeacherWorkflowTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Demo',
			code='SCH-G1',
			address='Nouakchott',
			phone='22230001',
			school_type=School.SchoolType.SCHOOL,
		)
		self.academic_year = AcademicYear.objects.filter(school=self.school, is_active=True).first()
		if not self.academic_year:
			self.academic_year = AcademicYear.objects.create(
				school=self.school,
				name='2025/2026',
				start_date=date(2025, 9, 1),
				end_date=date(2026, 6, 30),
				is_active=True,
			)
		self.level = Level.objects.create(name='6e', order=1, school_cycle=Level.SchoolCycle.PRIMARY)
		self.cycle = StudyCycle.objects.create(name='Cycle Ecole')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='6e', order=1)
		self.period = LevelPeriod.objects.create(
			level=self.cycle_level,
			period_type=LevelPeriod.PeriodType.TRIMESTER,
			name='T1',
			order=1,
		)
		self.assigned_class = SchoolClass.objects.create(
			school=self.school,
			level=self.level,
			academic_year=self.academic_year,
			name='6A',
		)
		self.other_class = SchoolClass.objects.create(
			school=self.school,
			level=self.level,
			academic_year=self.academic_year,
			name='6B',
		)
		self.subject = Subject.objects.create(name='Mathematiques')
		SubjectCoefficient.objects.create(
			subject=self.subject,
			level=self.level,
			academic_year=self.academic_year,
			coefficient=1,
		)

		self.teacher_user = User.objects.create_user(
			phone='31230001',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Demo',
		)
		self.teacher_profile = TeacherProfile.objects.create(user=self.teacher_user, school=self.school)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=self.subject,
			academic_year=self.academic_year,
		)

		self.assigned_student = self._create_student('Awa Assigned', self.assigned_class, 'S-001')
		self.unassigned_student = self._create_student('Awa Other', self.other_class, 'S-002')

	def _create_student(self, full_name, school_class, registration_number):
		parent_user = User.objects.create_user(
			phone=f'412{registration_number[-3:]}01',
			password='secret123',
			role=User.Role.PARENT,
		)
		parent_profile = ParentProfile.objects.create(user=parent_user, school=self.school)
		return Student.objects.create(
			school=self.school,
			parent=parent_profile,
			current_class=school_class,
			academic_year=self.academic_year,
			full_name=full_name,
			gender=Student.Gender.FEMALE,
			birth_date=date(2010, 1, 1),
			registration_number=registration_number,
			call_number=int(registration_number[-3:]),
		)

	def test_teacher_search_students_only_returns_assigned_class_students(self):
		self.client.force_authenticate(self.teacher_user)

		response = self.client.get(
			'/api/operations/grades/teacher-students/',
			{
				'q': 'Awa',
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 1)
		self.assertEqual(response.data[0]['id'], self.assigned_student.id)
		self.assertEqual(response.data[0]['current_class_id'], self.assigned_class.id)

	def test_teacher_batch_accepts_sparse_devoirs_and_calculates_average(self):
		self.client.force_authenticate(self.teacher_user)

		response = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': self.subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '12',
				'test_2': '14',
				'test_3': '',
				'exam': '',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertEqual(response.data['created_count'], 2)
		self.assertEqual(response.data['grade_summary']['test_average'], 13.0)
		self.assertIsNone(response.data['grade_summary']['exam'])
		self.assertEqual(response.data['grade_summary']['subject_average'], 13.0)

		stored_tests = Grade.objects.filter(
			student=self.assigned_student,
			subject=self.subject,
			academic_year=self.academic_year,
			type=Grade.GradeType.TEST,
		).order_by('test_number')
		self.assertEqual(stored_tests.count(), 2)
		self.assertEqual(list(stored_tests.values_list('test_number', flat=True)), [1, 2])

		average_response = self.client.get(f'/api/operations/grades/student/{self.assigned_student.id}/average/')
		self.assertEqual(average_response.status_code, status.HTTP_200_OK)
		self.assertEqual(average_response.data['general_average'], 13.0)
		self.assertEqual(average_response.data['details'][0]['subject_average'], 13.0)

	def test_teacher_batch_can_save_three_tests_and_exam(self):
		self.client.force_authenticate(self.teacher_user)

		response = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': self.subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '12',
				'test_2': '13',
				'test_3': '14',
				'exam': '15',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertEqual(response.data['created_count'], 4)
		self.assertEqual(response.data['grade_summary']['test_average'], 13.0)
		self.assertEqual(response.data['grade_summary']['exam'], 15.0)
		self.assertEqual(response.data['grade_summary']['subject_average'], 13.5)
		self.assertEqual(
			list(
				Grade.objects.filter(
					student=self.assigned_student,
					subject=self.subject,
					academic_year=self.academic_year,
				).order_by('type', 'test_number').values_list('type', 'test_number')
			),
			[(Grade.GradeType.EXAM, None), (Grade.GradeType.TEST, 1), (Grade.GradeType.TEST, 2), (Grade.GradeType.TEST, 3)],
		)

	def test_teacher_class_gradebook_school_returns_three_tests_and_exam(self):
		self.client.force_authenticate(self.teacher_user)
		Grade.objects.create(
			student=self.assigned_student,
			subject=self.subject,
			academic_year=self.academic_year,
			period=self.period,
			type=Grade.GradeType.TEST,
			test_number=Grade.TestNumber.FIRST,
			value='12',
			entered_by=self.teacher_profile,
		)

		response = self.client.get(
			'/api/operations/grades/teacher-class-gradebook/',
			{
				'class_id': self.assigned_class.id,
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.SCHOOL)
		self.assertEqual(response.data['form_fields'], ['test_1', 'test_2', 'test_3', 'exam'])
		self.assertEqual(len(response.data['rows']), 1)
		self.assertEqual(response.data['rows'][0]['values']['test_1'], 12.0)
		self.assertIsNone(response.data['rows'][0]['values']['test_2'])
		self.assertTrue(response.data['rows'][0]['actions']['can_edit'])

	def test_teacher_class_gradebook_school_supports_search_by_call_number(self):
		self.client.force_authenticate(self.teacher_user)

		response = self.client.get(
			'/api/operations/grades/teacher-class-gradebook/',
			{
				'class_id': self.assigned_class.id,
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
				'call_number': 1,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data['rows']), 1)
		self.assertEqual(response.data['rows'][0]['student_id'], self.assigned_student.id)
		self.assertEqual(response.data['rows'][0]['call_number'], 1)

	def test_teacher_class_progress_cards_returns_graded_over_total(self):
		self.client.force_authenticate(self.teacher_user)
		second_student = self._create_student('Awa Second', self.assigned_class, 'S-003')
		Grade.objects.create(
			student=self.assigned_student,
			subject=self.subject,
			academic_year=self.academic_year,
			period=self.period,
			type=Grade.GradeType.TEST,
			test_number=Grade.TestNumber.FIRST,
			value='12',
			entered_by=self.teacher_profile,
		)

		response = self.client.get(
			'/api/operations/grades/teacher-class-progress-cards/',
			{
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data['cards']), 1)
		card = response.data['cards'][0]
		self.assertEqual(card['class_id'], self.assigned_class.id)
		self.assertEqual(card['graded_students'], 1)
		self.assertEqual(card['total_students'], 2)
		self.assertEqual(card['progress'], '1/2')
		# Le libellé affiche le niveau de la classe (plus précis que le cycle)
		self.assertEqual(card['context_label'], self.level.name)

	def test_school_report_card_is_generated_when_all_class_subjects_are_complete(self):
		second_subject = Subject.objects.create(name='Francais')
		SubjectCoefficient.objects.create(
			subject=second_subject,
			level=self.level,
			academic_year=self.academic_year,
			coefficient=2,
		)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=second_subject,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.teacher_user)
		first_response = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': self.subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '12',
				'exam': '14',
			},
			format='json',
		)
		self.assertEqual(first_response.status_code, status.HTTP_201_CREATED)
		self.assertFalse(first_response.data['report_card_status']['ready'])

		second_response = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': second_subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '10',
				'exam': '12',
			},
			format='json',
		)
		self.assertEqual(second_response.status_code, status.HTTP_201_CREATED)
		self.assertTrue(second_response.data['report_card_status']['ready'])

		report_card = ReportCard.objects.get(
			student=self.assigned_student,
			academic_year=self.academic_year,
			period=self.period,
		)
		self.assertTrue(report_card.is_complete)
		self.assertEqual(report_card.status, 'valid')
		self.assertEqual(report_card.lines.count(), 2)
		self.assertTrue(all(line.status == 'valid' for line in report_card.lines.all()))

		report_response = self.client.get(
			f'/api/operations/grades/student/{self.assigned_student.id}/report-card/',
			{
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
			},
		)
		self.assertEqual(report_response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(report_response.data['lines']), 2)
		self.assertEqual(report_response.data['status'], 'valid')

	def test_school_report_card_status_is_ajournee_if_general_average_below_threshold(self):
		second_subject = Subject.objects.create(name='Francais 2')
		SubjectCoefficient.objects.create(
			subject=second_subject,
			level=self.level,
			academic_year=self.academic_year,
			coefficient=2,
		)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=second_subject,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.teacher_user)
		self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': self.subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '12',
				'exam': '14',
			},
			format='json',
		)

		response = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': second_subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '6',
				'exam': '6',
			},
			format='json',
		)
		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertTrue(response.data['report_card_status']['ready'])
		self.assertEqual(response.data['report_card_status']['report_card']['status'], 'ajournee')

		report_card = ReportCard.objects.get(
			student=self.assigned_student,
			academic_year=self.academic_year,
			period=self.period,
		)
		self.assertEqual(report_card.status, 'ajournee')
		self.assertTrue(report_card.lines.filter(status='ajournee').exists())

	def test_grade_patch_recalculates_report_card_automatically(self):
		second_subject = Subject.objects.create(name='Physique')
		SubjectCoefficient.objects.create(
			subject=second_subject,
			level=self.level,
			academic_year=self.academic_year,
			coefficient=2,
		)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=second_subject,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.teacher_user)
		self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': self.subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '12',
				'exam': '14',
			},
			format='json',
		)
		self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': second_subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '10',
				'exam': '12',
			},
			format='json',
		)

		report_card = ReportCard.objects.get(
			student=self.assigned_student,
			academic_year=self.academic_year,
			period=self.period,
		)
		self.assertEqual(report_card.status, 'valid')

		exam_grade = Grade.objects.get(
			student=self.assigned_student,
			subject=second_subject,
			academic_year=self.academic_year,
			period=self.period,
			type=Grade.GradeType.EXAM,
		)
		patch_response = self.client.patch(
			f'/api/operations/grades/{exam_grade.id}/',
			{'value': '2'},
			format='json',
		)
		self.assertEqual(patch_response.status_code, status.HTTP_200_OK, patch_response.data)

		report_card.refresh_from_db()
		self.assertEqual(report_card.status, 'ajournee')

	def test_grade_delete_invalidates_report_card_automatically(self):
		second_subject = Subject.objects.create(name='Chimie')
		SubjectCoefficient.objects.create(
			subject=second_subject,
			level=self.level,
			academic_year=self.academic_year,
			coefficient=2,
		)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=second_subject,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.teacher_user)
		self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': self.subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '12',
				'exam': '14',
			},
			format='json',
		)
		self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.assigned_student.id,
				'subject': second_subject.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '10',
				'exam': '12',
			},
			format='json',
		)

		self.assertTrue(
			ReportCard.objects.filter(
				student=self.assigned_student,
				academic_year=self.academic_year,
				period=self.period,
			).exists()
		)

		exam_grade = Grade.objects.get(
			student=self.assigned_student,
			subject=second_subject,
			academic_year=self.academic_year,
			period=self.period,
			type=Grade.GradeType.EXAM,
		)
		delete_response = self.client.delete(f'/api/operations/grades/{exam_grade.id}/')
		self.assertEqual(delete_response.status_code, status.HTTP_204_NO_CONTENT)

		self.assertFalse(
			ReportCard.objects.filter(
				student=self.assigned_student,
				academic_year=self.academic_year,
				period=self.period,
			).exists()
		)


class GradeTeacherUniversityWorkflowTests(APITestCase):
	def setUp(self):
		self.university = School.objects.create(
			name='Universite Demo',
			code='UNI-G1',
			address='Nouakchott',
			phone='22230002',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.academic_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		self.level = Level.objects.create(name='L1', order=1, school_cycle=Level.SchoolCycle.UNIVERSITY)
		self.cycle = StudyCycle.objects.create(name='Cycle Univ')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='L1', order=1)
		self.period = LevelPeriod.objects.create(
			level=self.cycle_level,
			period_type=LevelPeriod.PeriodType.SEMESTER,
			name='S1',
			order=1,
		)
		self.assigned_class = SchoolClass.objects.create(
			school=self.university,
			level=self.level,
			academic_year=self.academic_year,
			specialty=None,
			name='L1-A',
		)
		self.subject = Subject.objects.create(name='Algebre')
		SubjectCoefficient.objects.create(
			subject=self.subject,
			level=self.level,
			academic_year=self.academic_year,
			coefficient=1,
		)

		self.teacher_user = User.objects.create_user(
			phone='31230011',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Univ',
		)
		self.teacher_profile = TeacherProfile.objects.create(user=self.teacher_user, school=self.university)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=self.subject,
			academic_year=self.academic_year,
		)

		parent_user = User.objects.create_user(
			phone='42230011',
			password='secret123',
			role=User.Role.PARENT,
		)
		parent_profile = ParentProfile.objects.create(user=parent_user, school=self.university)
		self.student = Student.objects.create(
			school=self.university,
			parent=parent_profile,
			current_class=self.assigned_class,
			academic_year=self.academic_year,
			full_name='Etudiant Univ',
			gender=Student.Gender.MALE,
			birth_date=date(2005, 1, 1),
			registration_number='U-001',
		)

	def test_university_teacher_batch_rejects_test2_and_test3(self):
		self.client.force_authenticate(self.teacher_user)

		# Pour université on doit passer structured_subject
		module = AcademicModule.objects.create(
			specialty=DepartmentSpecialty.objects.create(
				department=UniversityDepartment.objects.create(university=self.university, name='Dept Test'),
				name='Spec Test',
			),
			level=self.cycle_level,
			period=self.period,
			name='Module Test',
		)
		ss = StructuredSubject.objects.create(
			mode=StructuredSubject.StructureMode.UNIVERSITY,
			cycle=self.cycle,
			level=self.cycle_level,
			period=self.period,
			specialty=module.specialty,
			module=module,
			name='Algebre',
			coefficient=2,
		)

		response = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.student.id,
				'structured_subject': ss.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '14',
				'test_2': '13',
				'exam': '15',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn('University grading supports only one test', response.data['detail'])

	def test_university_teacher_class_gradebook_returns_test1_and_exam_columns(self):
		self.client.force_authenticate(self.teacher_user)
		Grade.objects.create(
			student=self.student,
			subject=self.subject,
			academic_year=self.academic_year,
			period=self.period,
			type=Grade.GradeType.TEST,
			test_number=Grade.TestNumber.FIRST,
			value='14',
			entered_by=self.teacher_profile,
		)

		response = self.client.get(
			'/api/operations/grades/teacher-class-gradebook/',
			{
				'class_id': self.assigned_class.id,
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.UNIVERSITY)
		self.assertEqual(response.data['form_fields'], ['test_1', 'exam'])
		self.assertEqual(response.data['rows'][0]['values']['test_1'], 14.0)
		self.assertTrue(response.data['rows'][0]['actions']['can_edit'])

	def test_university_teacher_class_gradebook_supports_search_by_registration_number(self):
		self.client.force_authenticate(self.teacher_user)
		response = self.client.get(
			'/api/operations/grades/teacher-class-gradebook/',
			{
				'class_id': self.assigned_class.id,
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
				'registration_number': 'U-001',
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data['rows']), 1)
		self.assertEqual(response.data['rows'][0]['student_id'], self.student.id)
		self.assertEqual(response.data['rows'][0]['registration_number'], 'U-001')

	def test_university_teacher_class_progress_cards_uses_specialty_label(self):
		from academics.models import DepartmentSpecialty, UniversityDepartment

		department = UniversityDepartment.objects.create(university=self.university, name='Sciences')
		specialty = DepartmentSpecialty.objects.create(department=department, name='Informatique')
		self.assigned_class.specialty = specialty
		self.assigned_class.save(update_fields=['specialty'])

		self.client.force_authenticate(self.teacher_user)
		Grade.objects.create(
			student=self.student,
			subject=self.subject,
			academic_year=self.academic_year,
			period=self.period,
			type=Grade.GradeType.TEST,
			test_number=Grade.TestNumber.FIRST,
			value='14',
			entered_by=self.teacher_profile,
		)

		response = self.client.get(
			'/api/operations/grades/teacher-class-progress-cards/',
			{
				'subject_id': self.subject.id,
				'academic_year_id': self.academic_year.id,
				'period_id': self.period.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data['cards']), 1)
		card = response.data['cards'][0]
		self.assertEqual(card['class_id'], self.assigned_class.id)
		self.assertEqual(card['progress'], '1/1')
		self.assertEqual(card['context_label'], 'Informatique')

	def test_university_teacher_batch_generates_university_report_card_when_complete(self):
		"""
		Quand toutes les matières du semestre sont saisies (devoir + compos),
		le système génère automatiquement le relevé de notes universitaire.
		"""
		# Créer département, spécialité, module, matières structurées
		department = UniversityDepartment.objects.create(university=self.university, name='Sciences')
		specialty = DepartmentSpecialty.objects.create(department=department, name='Informatique')
		module = AcademicModule.objects.create(
			specialty=specialty,
			level=self.cycle_level,
			period=self.period,
			name='Module Informatique',
		)
		ss_algebre = StructuredSubject.objects.create(
			mode=StructuredSubject.StructureMode.UNIVERSITY,
			cycle=self.cycle,
			level=self.cycle_level,
			period=self.period,
			specialty=specialty,
			module=module,
			name='Algebre',
			coefficient=2,
		)
		ss_algo = StructuredSubject.objects.create(
			mode=StructuredSubject.StructureMode.UNIVERSITY,
			cycle=self.cycle,
			level=self.cycle_level,
			period=self.period,
			specialty=specialty,
			module=module,
			name='Algorithmique',
			coefficient=3,
		)

		# Lier l'étudiant à la spécialité
		self.student.specialty = specialty
		self.student.save(update_fields=['specialty'])
		self.assigned_class.specialty = specialty
		self.assigned_class.cycle = self.cycle
		self.assigned_class.cycle_level = self.cycle_level
		self.assigned_class.save(update_fields=['specialty', 'cycle', 'cycle_level'])

		# Créer les matières de base et les affectations enseignant
		subject_algebre = Subject.objects.create(name='Algebre')
		subject_algo = Subject.objects.create(name='Algorithmique')
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=subject_algebre,
			structured_subject=ss_algebre,
			academic_year=self.academic_year,
		)
		TeachingAssignment.objects.create(
			teacher=self.teacher_profile,
			school_class=self.assigned_class,
			subject=subject_algo,
			structured_subject=ss_algo,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.teacher_user)

		# Saisie Algèbre (devoir + compos)
		resp1 = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.student.id,
				'structured_subject': ss_algebre.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '14',
				'exam': '16',
			},
			format='json',
		)
		self.assertEqual(resp1.status_code, status.HTTP_201_CREATED, resp1.data)
		# Incomplet: Algorithmique manque encore
		self.assertFalse(resp1.data['report_card_status']['ready'])

		# Saisie Algorithmique (devoir + compos)
		resp2 = self.client.post(
			'/api/operations/grades/teacher-batch/',
			{
				'student': self.student.id,
				'structured_subject': ss_algo.id,
				'academic_year': self.academic_year.id,
				'period': self.period.id,
				'test_1': '10',
				'exam': '12',
			},
			format='json',
		)
		self.assertEqual(resp2.status_code, status.HTTP_201_CREATED, resp2.data)
		# Complet: relevé généré
		self.assertTrue(resp2.data['report_card_status']['ready'], resp2.data)

		# Vérifier la persistance
		report_card = UniversityReportCard.objects.get(
			student=self.student,
			academic_year=self.academic_year,
			period=self.period,
		)
		self.assertTrue(report_card.is_complete)
		self.assertEqual(report_card.status, 'valid')
		self.assertEqual(report_card.specialty_name, 'Informatique')
		self.assertEqual(report_card.modules.count(), 1)
		self.assertEqual(report_card.modules.first().lines.count(), 2)
		self.assertEqual(report_card.modules.first().status, 'valid')
		self.assertTrue(all(line.status == 'valid' for line in report_card.modules.first().lines.all()))

		# Vérifier la moyenne générale (formule université : devoir × 0,4 + compos × 0,6) :
		# Algèbre : 14×0,4 + 16×0,6 = 15,2 ; coef 2 → 30,4
		# Algo    : 10×0,4 + 12×0,6 = 11,2 ; coef 3 → 33,6
		# Moyenne générale = (30,4 + 33,6) / (2 + 3) = 64 / 5 = 12,80
		self.assertEqual(float(report_card.general_average), 12.80)

		# Récupérer via endpoint
		resp_get = self.client.get(
			f'/api/operations/grades/student/{self.student.id}/university-report-card/',
			{'academic_year_id': self.academic_year.id, 'period_id': self.period.id},
		)
		self.assertEqual(resp_get.status_code, status.HTTP_200_OK)
		self.assertEqual(len(resp_get.data['modules']), 1)
		self.assertEqual(resp_get.data['specialty_name'], 'Informatique')
		self.assertEqual(resp_get.data['status'], 'valid')
		self.assertFalse(ReportCard.objects.filter(student=self.student).exists())

