from datetime import date
from unittest.mock import patch

from rest_framework import status
from rest_framework.test import APITestCase

from academics.models import AcademicYear, CycleLevel, DepartmentSpecialty, Level, SchoolClass, Student, StructuredSubject, StudyCycle, Subject, TeachingAssignment, UniversityDepartment
from accounts.models import DirectorProfile, ParentProfile, SecretaryProfile, TeacherProfile, User
from schools.models import School


class UniversityDirectorDashboardTests(APITestCase):
	def setUp(self):
		self.university = School.objects.create(
			name='Universite Demo',
			code='UNI-D1',
			address='Nouakchott',
			phone='21230001',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.director_user = User.objects.create_user(
			phone='31230001',
			password='secret123',
			role=User.Role.DIRECTOR,
			full_name='Directeur Univ',
		)
		DirectorProfile.objects.create(user=self.director_user, school=self.university)

		self.academic_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		if not self.academic_year:
			self.academic_year = AcademicYear.objects.create(
				school=self.university,
				name='2025/2026',
				start_date=date(2025, 9, 1),
				end_date=date(2026, 6, 30),
				is_active=True,
			)
		self.level = Level.objects.create(name='L1', order=1)
		self.school_class = SchoolClass.objects.create(
			school=self.university,
			level=self.level,
			academic_year=self.academic_year,
			name='L1-A',
		)

		self.dep_sciences = UniversityDepartment.objects.create(university=self.university, name='Sciences')
		self.dep_management = UniversityDepartment.objects.create(university=self.university, name='Management')
		self.spec_info = DepartmentSpecialty.objects.create(department=self.dep_sciences, name='Informatique')
		self.spec_math = DepartmentSpecialty.objects.create(department=self.dep_sciences, name='Mathematiques')
		self.spec_finance = DepartmentSpecialty.objects.create(department=self.dep_management, name='Finance')

		parent_user_1 = User.objects.create_user(phone='41230001', password='secret123', role=User.Role.PARENT)
		parent_user_2 = User.objects.create_user(phone='41230002', password='secret123', role=User.Role.PARENT)
		parent_user_3 = User.objects.create_user(phone='41230003', password='secret123', role=User.Role.PARENT)
		parent_profile_1 = ParentProfile.objects.create(user=parent_user_1, school=self.university)
		parent_profile_2 = ParentProfile.objects.create(user=parent_user_2, school=self.university)
		parent_profile_3 = ParentProfile.objects.create(user=parent_user_3, school=self.university)

		Student.objects.create(
			school=self.university,
			parent=parent_profile_1,
			current_class=self.school_class,
			academic_year=self.academic_year,
			specialty=self.spec_info,
			full_name='Etudiant Info',
			gender=Student.Gender.MALE,
			birth_date=date(2005, 1, 1),
			registration_number='U-001',
		)
		Student.objects.create(
			school=self.university,
			parent=parent_profile_2,
			current_class=self.school_class,
			academic_year=self.academic_year,
			specialty=self.spec_math,
			full_name='Etudiant Math',
			gender=Student.Gender.FEMALE,
			birth_date=date(2005, 2, 2),
			registration_number='U-002',
		)
		Student.objects.create(
			school=self.university,
			parent=parent_profile_3,
			current_class=self.school_class,
			academic_year=self.academic_year,
			specialty=self.spec_finance,
			full_name='Etudiant Finance',
			gender=Student.Gender.MALE,
			birth_date=date(2005, 3, 3),
			registration_number='U-003',
		)

	def test_university_director_can_view_department_specialty_and_student_counts(self):
		self.client.force_authenticate(self.director_user)

		response = self.client.get('/api/academics/university-director-dashboard/cards/')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['university_id'], self.university.id)
		self.assertEqual(response.data['total_departments'], 2)
		self.assertEqual(response.data['total_specialties'], 3)

		departments = {item['department_name']: item for item in response.data['departments']}
		self.assertEqual(departments['Sciences']['specialties_count'], 2)
		self.assertEqual(departments['Sciences']['students_count'], 2)
		self.assertEqual(departments['Management']['specialties_count'], 1)
		self.assertEqual(departments['Management']['students_count'], 1)

		sciences_specialties = {item['specialty_name']: item for item in departments['Sciences']['specialties']}
		self.assertEqual(sciences_specialties['Informatique']['students_count'], 1)
		self.assertEqual(sciences_specialties['Mathematiques']['students_count'], 1)

	def test_school_director_cannot_use_university_dashboard(self):
		school = School.objects.create(
			name='Ecole Demo',
			code='SCH-D1',
			address='Rosso',
			phone='21230002',
			school_type=School.SchoolType.SCHOOL,
		)
		school_director_user = User.objects.create_user(
			phone='31230002',
			password='secret123',
			role=User.Role.DIRECTOR,
		)
		DirectorProfile.objects.create(user=school_director_user, school=school)
		self.client.force_authenticate(school_director_user)

		response = self.client.get('/api/academics/university-director-dashboard/cards/')

		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class SpecialtyChangeRequestTests(APITestCase):
	def setUp(self):
		self.university = School.objects.create(
			name='Universite Flux',
			code='UNI-F1',
			address='Nouakchott',
			phone='21230010',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.director_user = User.objects.create_user(
			phone='31230010',
			password='secret123',
			role=User.Role.DIRECTOR,
		)
		DirectorProfile.objects.create(user=self.director_user, school=self.university)

		self.secretary_user = User.objects.create_user(
			phone='32230010',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.university)

		self.academic_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		self.level = Level.objects.create(name='L2', order=2)
		self.school_class = SchoolClass.objects.create(
			school=self.university,
			level=self.level,
			academic_year=self.academic_year,
			name='L2-A',
		)

		self.department = UniversityDepartment.objects.create(university=self.university, name='Sciences')
		self.from_specialty = DepartmentSpecialty.objects.create(department=self.department, name='Physique')
		self.to_specialty = DepartmentSpecialty.objects.create(department=self.department, name='Chimie')

		parent_user = User.objects.create_user(phone='41230010', password='secret123', role=User.Role.PARENT)
		parent_profile = ParentProfile.objects.create(user=parent_user, school=self.university)
		self.student = Student.objects.create(
			school=self.university,
			parent=parent_profile,
			current_class=self.school_class,
			academic_year=self.academic_year,
			specialty=self.from_specialty,
			full_name='Etudiant Flux',
			gender=Student.Gender.MALE,
			birth_date=date(2004, 5, 1),
			registration_number='UF-001',
		)

	def test_university_specialty_change_request_can_be_approved_by_director(self):
		self.client.force_authenticate(self.secretary_user)
		create_response = self.client.post(
			'/api/academics/specialty-change-requests/',
			{
				'student': self.student.id,
				'from_specialty': self.from_specialty.id,
				'to_specialty': self.to_specialty.id,
				'reason': 'Reorientation',
			},
			format='json',
		)
		self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)

		request_id = create_response.data['id']
		self.client.force_authenticate(self.director_user)
		approve_response = self.client.post(f'/api/academics/specialty-change-requests/{request_id}/approve/')

		self.assertEqual(approve_response.status_code, status.HTTP_200_OK)
		self.student.refresh_from_db()
		self.assertEqual(self.student.specialty_id, self.to_specialty.id)

	def test_school_director_cannot_request_specialty_change(self):
		school = School.objects.create(
			name='Ecole Flux',
			code='SCH-F1',
			address='Rosso',
			phone='21230011',
			school_type=School.SchoolType.SCHOOL,
		)
		school_director_user = User.objects.create_user(
			phone='31230011',
			password='secret123',
			role=User.Role.DIRECTOR,
		)
		DirectorProfile.objects.create(user=school_director_user, school=school)
		self.client.force_authenticate(school_director_user)

		response = self.client.post(
			'/api/academics/specialty-change-requests/',
			{
				'student': self.student.id,
				'from_specialty': self.from_specialty.id,
				'to_specialty': self.to_specialty.id,
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class AcademicYearRealtimeRolloverTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Rollover',
			code='SCH-ROLL-1',
			address='Nouakchott',
			phone='21239999',
			school_type=School.SchoolType.SCHOOL,
		)
		AcademicYear.objects.filter(school=self.school).delete()
		self.old_year = AcademicYear.objects.create(
			school=self.school,
			name='2025/2026',
			start_date=date(2025, 10, 1),
			end_date=date(2026, 7, 31),
			is_active=True,
		)

		self.director_user = User.objects.create_user(
			phone='31239999',
			password='secret123',
			role=User.Role.DIRECTOR,
		)
		DirectorProfile.objects.create(user=self.director_user, school=self.school)
		self.client.force_authenticate(self.director_user)

	def test_october_switches_to_new_active_year_automatically(self):
		with patch('academics.services.timezone.localdate', return_value=date(2026, 10, 5)):
			response = self.client.get('/api/academics/academic-years/')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.old_year.refresh_from_db()
		self.assertFalse(self.old_year.is_active)

		new_year = AcademicYear.objects.get(school=self.school, name='2026/2027')
		self.assertTrue(new_year.is_active)
		self.assertEqual(new_year.start_date, date(2026, 10, 1))
		self.assertEqual(new_year.end_date, date(2027, 7, 31))

	def test_august_deactivates_current_year_and_prepares_next_one(self):
		with patch('academics.services.timezone.localdate', return_value=date(2026, 8, 15)):
			response = self.client.get('/api/academics/academic-years/')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.old_year.refresh_from_db()
		self.assertFalse(self.old_year.is_active)
		self.assertFalse(AcademicYear.objects.filter(school=self.school, is_active=True).exists())

		next_year = AcademicYear.objects.get(school=self.school, name='2026/2027')
		self.assertFalse(next_year.is_active)
		self.assertEqual(next_year.start_date, date(2026, 10, 1))
		self.assertEqual(next_year.end_date, date(2027, 7, 31))


class ClassFormOptionsTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Cycles',
			code='SCH-C1',
			address='Atar',
			phone='21230100',
			school_type=School.SchoolType.SCHOOL,
		)
		self.secretary_user = User.objects.create_user(
			phone='32230100',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.school)

		Level.objects.create(name='1ere Annee Primaire', order=1, school_cycle=Level.SchoolCycle.PRIMARY)
		Level.objects.create(name='2eme Annee Primaire', order=2, school_cycle=Level.SchoolCycle.PRIMARY)
		Level.objects.create(name='1ere Annee College', order=3, school_cycle=Level.SchoolCycle.COLLEGE)

		self.primary = StudyCycle.objects.create(name='Primaire', institution_type='school', order=1)
		self.college = StudyCycle.objects.create(name='College', institution_type='school', order=2)
		StudyCycle.objects.create(name='Lycee', institution_type='school', order=3)
		StudyCycle.objects.create(name='Licence', institution_type='university', order=1)
		CycleLevel.objects.create(cycle=self.primary, name='1ere Annee', order=1)
		CycleLevel.objects.create(cycle=self.primary, name='2eme Annee', order=2)
		CycleLevel.objects.create(cycle=self.college, name='1ere AS', order=1)

	def test_secretary_school_can_get_cycles_and_levels_by_cycle(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.get('/api/academics/classes/form-options/', {'cycle_id': self.primary.id})

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.SCHOOL)
		self.assertEqual(response.data['school_id'], self.school.id)
		# Seuls les cycles scolaires sont proposés (pas la Licence)
		self.assertEqual(len(response.data['cycles']), 3)
		self.assertEqual(len(response.data['cycle_levels']), 2)
		self.assertTrue(all(item['cycle'] == self.primary.id for item in response.data['cycle_levels']))

	def test_level_list_can_be_filtered_by_cycle(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.get('/api/academics/levels/', {'school_cycle': Level.SchoolCycle.COLLEGE})

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 1)
		self.assertEqual(response.data[0]['school_cycle'], Level.SchoolCycle.COLLEGE)


class UniversitySecretaryClassWorkflowTests(APITestCase):
	def setUp(self):
		self.university = School.objects.create(
			name='Universite Formulaire',
			code='UNI-CF1',
			address='Nouakchott',
			phone='21230110',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.secretary_user = User.objects.create_user(
			phone='32230110',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.university)

		self.academic_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		self.department = UniversityDepartment.objects.create(university=self.university, name='Sciences')
		self.specialty = DepartmentSpecialty.objects.create(department=self.department, name='Informatique')
		self.cycle = StudyCycle.objects.create(name='Licence', institution_type='university')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='L1', order=1)
		CycleLevel.objects.create(cycle=self.cycle, name='L2', order=2)
		self.department_2 = UniversityDepartment.objects.create(university=self.university, name='Lettres')
		DepartmentSpecialty.objects.create(department=self.department_2, name='Histoire')

	def test_university_secretary_gets_department_specialty_cycle_options(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.get(
			'/api/academics/classes/form-options/',
			{'department_id': self.department.id, 'cycle_id': self.cycle.id},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.UNIVERSITY)
		self.assertEqual(len(response.data['departments']), 2)
		self.assertEqual(len(response.data['specialties']), 1)
		self.assertEqual(len(response.data['cycles']), 1)
		self.assertEqual(len(response.data['cycle_levels']), 2)

	def test_university_secretary_can_create_class_with_department_specialty_cycle_and_level(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/classes/',
			{
				'school': self.university.id,
				'academic_year': self.academic_year.id,
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'name': 'L1 INFO A',
				'capacity': 45,
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertEqual(response.data['department'], self.department.id)
		self.assertEqual(response.data['specialty'], self.specialty.id)
		self.assertEqual(response.data['cycle'], self.cycle.id)
		self.assertEqual(response.data['cycle_level'], self.cycle_level.id)


class SchoolSecretaryStudentCreationTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Parent Auto',
			code='SCH-SP1',
			address='Rosso',
			phone='21230200',
			school_type=School.SchoolType.SCHOOL,
		)
		self.secretary_user = User.objects.create_user(
			phone='32230200',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.school)

		self.academic_year = AcademicYear.objects.filter(school=self.school, is_active=True).first()
		self.level_primary = Level.objects.create(name='6eme', order=1, school_cycle=Level.SchoolCycle.COLLEGE)
		self.college = StudyCycle.objects.create(name='College', institution_type='school', order=2)
		StudyCycle.objects.create(name='Primaire', institution_type='school', order=1)
		StudyCycle.objects.create(name='Lycee', institution_type='school', order=3)
		self.cycle_level_6 = CycleLevel.objects.create(cycle=self.college, name='6eme', order=1)
		CycleLevel.objects.create(cycle=self.college, name='5eme', order=2)
		self.class_a = SchoolClass.objects.create(
			school=self.school,
			level=self.level_primary,
			cycle=self.college,
			cycle_level=self.cycle_level_6,
			academic_year=self.academic_year,
			name='6e A',
			capacity=40,
		)

	def test_secretary_can_create_student_and_system_auto_creates_parent(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/students/',
			{
				'school': self.school.id,
				'current_class': self.class_a.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Eleve Auto Parent',
				'gender': Student.Gender.MALE,
				'birth_date': '2012-01-15',
				'registration_number': 'SC-1001',
				'parent_name': 'Parent Auto',
				'parent_phone': '41230200',
				'parent_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertTrue(User.objects.filter(phone='41230200', role=User.Role.PARENT).exists())

		created_student = Student.objects.get(id=response.data['id'])
		self.assertEqual(created_student.parent.school_id, self.school.id)
		self.assertEqual(created_student.student_type, Student.StudentType.SCHOOL_STUDENT)
		self.assertEqual(created_student.call_number, 1)

	def test_student_form_options_returns_cycles_levels_classes(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.get(
			'/api/academics/students/form-options/',
			{'cycle_id': self.college.id, 'cycle_level_id': self.cycle_level_6.id},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.SCHOOL)
		self.assertEqual(len(response.data['cycles']), 3)
		self.assertEqual(len(response.data['cycle_levels']), 2)
		self.assertTrue(all(item['cycle'] == self.college.id for item in response.data['cycle_levels']))
		self.assertEqual(len(response.data['classes']), 1)
		self.assertEqual(response.data['classes'][0]['id'], self.class_a.id)

	def test_secretary_reuses_existing_parent_by_phone(self):
		existing_parent_user = User.objects.create_user(
			phone='41230210',
			password='secret123',
			role=User.Role.PARENT,
			full_name='Parent Existant',
		)
		existing_parent_profile = ParentProfile.objects.create(user=existing_parent_user, school=self.school)

		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/students/',
			{
				'school': self.school.id,
				'current_class': self.class_a.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Eleve Parent Existant',
				'gender': Student.Gender.FEMALE,
				'birth_date': '2012-02-20',
				'registration_number': 'SC-1002',
				'parent_phone': '41230210',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		created_student = Student.objects.get(id=response.data['id'])
		self.assertEqual(created_student.parent_id, existing_parent_profile.id)
		self.assertEqual(created_student.call_number, 1)
		self.assertEqual(User.objects.filter(phone='41230210', role=User.Role.PARENT).count(), 1)

	def test_school_students_receive_incremental_call_numbers_per_class_and_year(self):
		self.client.force_authenticate(self.secretary_user)
		class_b = SchoolClass.objects.create(
			school=self.school,
			level=self.level_primary,
			academic_year=self.academic_year,
			name='6e B',
			capacity=40,
		)

		first = self.client.post(
			'/api/academics/students/',
			{
				'school': self.school.id,
				'current_class': self.class_a.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Eleve Numero Un',
				'gender': Student.Gender.MALE,
				'birth_date': '2012-03-01',
				'parent_name': 'Parent A',
				'parent_phone': '41230211',
				'parent_password': 'secret123',
			},
			format='json',
		)
		self.assertEqual(first.status_code, status.HTTP_201_CREATED, first.data)

		second = self.client.post(
			'/api/academics/students/',
			{
				'school': self.school.id,
				'current_class': self.class_a.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Eleve Numero Deux',
				'gender': Student.Gender.FEMALE,
				'birth_date': '2012-03-02',
				'parent_name': 'Parent B',
				'parent_phone': '41230212',
				'parent_password': 'secret123',
			},
			format='json',
		)
		self.assertEqual(second.status_code, status.HTTP_201_CREATED, second.data)

		third_other_class = self.client.post(
			'/api/academics/students/',
			{
				'school': self.school.id,
				'current_class': class_b.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Eleve Autre Classe',
				'gender': Student.Gender.MALE,
				'birth_date': '2012-03-03',
				'parent_name': 'Parent C',
				'parent_phone': '41230213',
				'parent_password': 'secret123',
			},
			format='json',
		)
		self.assertEqual(third_other_class.status_code, status.HTTP_201_CREATED, third_other_class.data)

		first_student = Student.objects.get(id=first.data['id'])
		second_student = Student.objects.get(id=second.data['id'])
		third_student = Student.objects.get(id=third_other_class.data['id'])

		self.assertEqual(first_student.call_number, 1)
		self.assertEqual(second_student.call_number, 2)
		self.assertEqual(third_student.call_number, 1)


class UniversitySecretaryStudentCreationTests(APITestCase):
	def setUp(self):
		self.university = School.objects.create(
			name='Universite Etudiants',
			code='UNI-ST1',
			address='Nouakchott',
			phone='21230300',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.secretary_user = User.objects.create_user(
			phone='32230300',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.university)

		self.academic_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		self.department = UniversityDepartment.objects.create(university=self.university, name='Informatique')
		self.specialty = DepartmentSpecialty.objects.create(department=self.department, name='Genie Logiciel')
		self.cycle = StudyCycle.objects.create(name='Master')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='M1', order=1)
		self.level = Level.objects.create(name='M1', order=1, school_cycle=Level.SchoolCycle.UNIVERSITY)
		self.school_class = SchoolClass.objects.create(
			school=self.university,
			level=self.level,
			academic_year=self.academic_year,
			department=self.department,
			specialty=self.specialty,
			cycle=self.cycle,
			cycle_level=self.cycle_level,
			name='M1-GL-A',
		)

	def test_university_student_form_options_are_dependency_based(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.get(
			'/api/academics/students/form-options/',
			{
				'department_id': self.department.id,
				'specialty_id': self.specialty.id,
				'cycle_id': self.cycle.id,
				'cycle_level_id': self.cycle_level.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.UNIVERSITY)
		self.assertEqual(len(response.data['departments']), 1)
		self.assertEqual(len(response.data['specialties']), 1)
		self.assertEqual(len(response.data['cycles']), 1)
		self.assertEqual(len(response.data['cycle_levels']), 1)
		self.assertEqual(len(response.data['classes']), 1)
		self.assertEqual(response.data['classes'][0]['id'], self.school_class.id)

	def test_university_secretary_can_create_student_with_student_credentials_and_auto_parent(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/students/',
			{
				'school': self.university.id,
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'current_class': self.school_class.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Etudiant Universite',
				'gender': Student.Gender.MALE,
				'birth_date': '2004-09-15',
				'registration_number': 'UNI-ST-0001',
				'student_phone': '41230300',
				'student_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		created_student = Student.objects.get(id=response.data['id'])

		created_parent_user = User.objects.get(phone='41230300')
		self.assertEqual(created_parent_user.role, User.Role.PARENT)
		self.assertEqual(created_parent_user.full_name, 'Etudiant Universite')
		self.assertEqual(created_student.parent.user_id, created_parent_user.id)
		self.assertEqual(created_student.parent.school_id, self.university.id)
		self.assertEqual(created_student.student_type, Student.StudentType.UNIVERSITY_STUDENT)
		self.assertIsNone(created_student.call_number)

	def test_university_student_creation_requires_registration_number(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/students/',
			{
				'school': self.university.id,
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'current_class': self.school_class.id,
				'academic_year': self.academic_year.id,
				'full_name': 'Etudiant Sans Matricule',
				'gender': Student.Gender.MALE,
				'birth_date': '2004-09-16',
				'student_phone': '41230301',
				'student_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn('registration_number', response.data)


class SchoolSecretaryTeacherAssignmentTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Professeurs',
			code='SCH-TP1',
			address='Kaedi',
			phone='21230400',
			school_type=School.SchoolType.SCHOOL,
		)
		self.secretary_user = User.objects.create_user(
			phone='32230400',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.school)

		self.academic_year = AcademicYear.objects.filter(school=self.school, is_active=True).first()
		self.level = Level.objects.create(name='4eme', order=1, school_cycle=Level.SchoolCycle.COLLEGE)
		self.level_2 = Level.objects.create(name='3eme', order=2, school_cycle=Level.SchoolCycle.COLLEGE)
		self.school_class = SchoolClass.objects.create(
			school=self.school,
			level=self.level,
			academic_year=self.academic_year,
			name='4e A',
		)
		self.school_class_b = SchoolClass.objects.create(
			school=self.school,
			level=self.level_2,
			academic_year=self.academic_year,
			name='3e B',
		)
		self.subject = Subject.objects.create(name='Mathematiques', is_active=True)
		self.cycle = StudyCycle.objects.create(name='College TP', institution_type='school')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='4eme', order=1)
		self.structured_subject = StructuredSubject.objects.create(
			mode=StructuredSubject.StructureMode.SCHOOL,
			cycle=self.cycle,
			level=self.cycle_level,
			name='Mathematiques',
			coefficient=4,
		)

	def test_school_secretary_can_create_teacher_and_assignment_in_same_form(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
				'teacher_name': 'Prof Maths',
				'teacher_phone': '41230400',
				'teacher_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertTrue(User.objects.filter(phone='41230400', role=User.Role.TEACHER).exists())
		assignment = TeachingAssignment.objects.get(id=response.data['id'])
		self.assertEqual(assignment.school_class_id, self.school_class.id)
		self.assertEqual(assignment.subject_id, self.subject.id)
		self.assertEqual(assignment.academic_year_id, self.academic_year.id)
		self.assertEqual(assignment.teacher.user.phone, '41230400')

	def test_system_refuses_if_subject_already_assigned_to_another_teacher_same_class_and_year(self):
		self.client.force_authenticate(self.secretary_user)
		first = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
				'teacher_name': 'Prof 1',
				'teacher_phone': '41230401',
				'teacher_password': 'secret123',
			},
			format='json',
		)
		self.assertEqual(first.status_code, status.HTTP_201_CREATED, first.data)

		second = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
				'teacher_name': 'Prof 2',
				'teacher_phone': '41230402',
				'teacher_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn('structured_subject', second.data)

	def test_secretary_can_search_teacher_by_phone_and_get_existing_assignments(self):
		teacher_user = User.objects.create_user(
			phone='41230410',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Existant',
		)
		teacher_profile = TeacherProfile.objects.create(user=teacher_user, school=self.school)
		TeachingAssignment.objects.create(
			teacher=teacher_profile,
			school_class=self.school_class,
			subject=self.subject,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.secretary_user)
		response = self.client.get('/api/academics/teaching-assignments/find-teacher-by-phone/', {'phone': '41230410'})

		self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
		self.assertEqual(response.data['teacher']['id'], teacher_profile.id)
		self.assertEqual(response.data['teacher']['full_name'], 'Prof Existant')
		self.assertEqual(len(response.data['assignments']), 1)
		self.assertEqual(response.data['assignments'][0]['school_class']['id'], self.school_class.id)

	def test_existing_teacher_can_be_assigned_to_multiple_classes(self):
		teacher_user = User.objects.create_user(
			phone='41230411',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Multi Classes',
		)
		teacher_profile = TeacherProfile.objects.create(user=teacher_user, school=self.school)

		self.client.force_authenticate(self.secretary_user)
		first = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'teacher': teacher_profile.id,
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
			},
			format='json',
		)
		self.assertEqual(first.status_code, status.HTTP_201_CREATED, first.data)

		second = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'teacher': teacher_profile.id,
				'school_class': self.school_class_b.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
			},
			format='json',
		)

		self.assertEqual(second.status_code, status.HTTP_201_CREATED, second.data)
		self.assertEqual(TeachingAssignment.objects.filter(teacher=teacher_profile).count(), 2)


class UniversitySecretaryTeacherAssignmentTests(APITestCase):
	def setUp(self):
		self.university = School.objects.create(
			name='Universite Profs',
			code='UNI-TP1',
			address='Nouakchott',
			phone='21230500',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.secretary_user = User.objects.create_user(
			phone='32230500',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		SecretaryProfile.objects.create(user=self.secretary_user, school=self.university)

		self.academic_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		self.department = UniversityDepartment.objects.create(university=self.university, name='Sciences')
		self.specialty = DepartmentSpecialty.objects.create(department=self.department, name='Informatique')
		self.cycle = StudyCycle.objects.create(name='Licence Profs', institution_type='university')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='L2', order=2)
		self.level = Level.objects.create(name='L2', order=2, school_cycle=Level.SchoolCycle.UNIVERSITY)
		self.school_class = SchoolClass.objects.create(
			school=self.university,
			level=self.level,
			academic_year=self.academic_year,
			department=self.department,
			specialty=self.specialty,
			cycle=self.cycle,
			cycle_level=self.cycle_level,
			name='L2 INFO A',
		)
		self.subject = Subject.objects.create(name='Algorithmique', is_active=True)
		self.department_2 = UniversityDepartment.objects.create(university=self.university, name='Mathematiques')
		self.specialty_2 = DepartmentSpecialty.objects.create(department=self.department_2, name='Analyse')
		self.cycle_level_2 = CycleLevel.objects.create(cycle=self.cycle, name='L3', order=3)
		self.level_2 = Level.objects.create(name='L3', order=3, school_cycle=Level.SchoolCycle.UNIVERSITY)
		self.school_class_2 = SchoolClass.objects.create(
			school=self.university,
			level=self.level_2,
			academic_year=self.academic_year,
			department=self.department_2,
			specialty=self.specialty_2,
			cycle=self.cycle,
			cycle_level=self.cycle_level_2,
			name='L3 MATH A',
		)
		self.structured_subject = StructuredSubject.objects.create(
			mode=StructuredSubject.StructureMode.UNIVERSITY,
			university=self.university,
			department=self.department,
			specialty=self.specialty,
			cycle=self.cycle,
			level=self.cycle_level,
			name='Algorithmique',
			coefficient=3,
		)
		self.structured_subject_2 = StructuredSubject.objects.create(
			mode=StructuredSubject.StructureMode.UNIVERSITY,
			university=self.university,
			department=self.department_2,
			specialty=self.specialty_2,
			cycle=self.cycle,
			level=self.cycle_level_2,
			name='Analyse',
			coefficient=3,
		)

	def test_university_assignment_form_options_are_dependency_based(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.get(
			'/api/academics/teaching-assignments/form-options/',
			{
				'department_id': self.department.id,
				'specialty_id': self.specialty.id,
				'cycle_id': self.cycle.id,
				'cycle_level_id': self.cycle_level.id,
			},
		)

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['school_type'], School.SchoolType.UNIVERSITY)
		self.assertEqual(len(response.data['departments']), 2)
		self.assertEqual(len(response.data['specialties']), 1)
		self.assertEqual(len(response.data['cycles']), 1)
		self.assertEqual(len(response.data['cycle_levels']), 2)
		self.assertEqual(len(response.data['classes']), 1)
		self.assertEqual(response.data['classes'][0]['id'], self.school_class.id)
		self.assertEqual(len(response.data['structured_subjects']), 1)
		self.assertEqual(response.data['structured_subjects'][0]['id'], self.structured_subject.id)

	def test_university_secretary_can_create_teacher_and_assignment_with_university_chain(self):
		self.client.force_authenticate(self.secretary_user)
		response = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
				'teacher_name': 'Prof Univ',
				'teacher_phone': '41230500',
				'teacher_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		created_assignment = TeachingAssignment.objects.get(id=response.data['id'])
		self.assertEqual(created_assignment.teacher.user.phone, '41230500')
		self.assertEqual(created_assignment.school_class_id, self.school_class.id)

	def test_university_refuses_subject_if_already_assigned_to_another_teacher_same_class_and_year(self):
		self.client.force_authenticate(self.secretary_user)
		first = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
				'teacher_name': 'Prof Univ 1',
				'teacher_phone': '41230501',
				'teacher_password': 'secret123',
			},
			format='json',
		)
		self.assertEqual(first.status_code, status.HTTP_201_CREATED, first.data)

		second = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
				'teacher_name': 'Prof Univ 2',
				'teacher_phone': '41230502',
				'teacher_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
		self.assertIn('structured_subject', second.data)

	def test_university_secretary_can_search_existing_teacher_by_phone(self):
		teacher_user = User.objects.create_user(
			phone='41230510',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Recherche Univ',
		)
		teacher_profile = TeacherProfile.objects.create(user=teacher_user, school=self.university)
		TeachingAssignment.objects.create(
			teacher=teacher_profile,
			school_class=self.school_class,
			subject=self.subject,
			academic_year=self.academic_year,
		)

		self.client.force_authenticate(self.secretary_user)
		response = self.client.get('/api/academics/teaching-assignments/find-teacher-by-phone/', {'phone': '41230510'})

		self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
		self.assertEqual(response.data['teacher']['id'], teacher_profile.id)
		self.assertEqual(response.data['teacher']['phone'], '41230510')
		self.assertEqual(len(response.data['assignments']), 1)

	def test_existing_university_teacher_can_be_assigned_to_other_specialty_and_level_class(self):
		teacher_user = User.objects.create_user(
			phone='41230511',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Multi Univ',
		)
		teacher_profile = TeacherProfile.objects.create(user=teacher_user, school=self.university)

		self.client.force_authenticate(self.secretary_user)
		first = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'teacher': teacher_profile.id,
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'school_class': self.school_class.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject.id,
				'academic_year': self.academic_year.id,
			},
			format='json',
		)
		self.assertEqual(first.status_code, status.HTTP_201_CREATED, first.data)

		second = self.client.post(
			'/api/academics/teaching-assignments/',
			{
				'teacher': teacher_profile.id,
				'department': self.department_2.id,
				'specialty': self.specialty_2.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level_2.id,
				'school_class': self.school_class_2.id,
				'subject': self.subject.id,
				'structured_subject': self.structured_subject_2.id,
				'academic_year': self.academic_year.id,
			},
			format='json',
		)

		self.assertEqual(second.status_code, status.HTTP_201_CREATED, second.data)
		self.assertEqual(TeachingAssignment.objects.filter(teacher=teacher_profile).count(), 2)


class ParentStudentPortalTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Parent Portal',
			code='SCH-PP1',
			address='Rosso',
			phone='21230700',
			school_type=School.SchoolType.SCHOOL,
		)
		self.academic_year = AcademicYear.objects.filter(school=self.school, is_active=True).first()
		self.level = Level.objects.create(name='5eme', order=1, school_cycle=Level.SchoolCycle.COLLEGE)
		self.school_class = SchoolClass.objects.create(
			school=self.school,
			level=self.level,
			academic_year=self.academic_year,
			name='5A',
		)

		self.parent_user = User.objects.create_user(
			phone='41230700',
			password='secret123',
			role=User.Role.PARENT,
			full_name='Parent Portal',
		)
		self.parent_profile = ParentProfile.objects.create(user=self.parent_user, school=self.school)

		self.student_one = Student.objects.create(
			school=self.school,
			parent=self.parent_profile,
			current_class=self.school_class,
			academic_year=self.academic_year,
			full_name='Eleve Un',
			gender=Student.Gender.MALE,
			birth_date=date(2011, 1, 1),
			registration_number='',
			call_number=1,
		)
		self.student_two = Student.objects.create(
			school=self.school,
			parent=self.parent_profile,
			current_class=self.school_class,
			academic_year=self.academic_year,
			full_name='Eleve Deux',
			gender=Student.Gender.FEMALE,
			birth_date=date(2011, 2, 2),
			registration_number='',
			call_number=2,
		)

	def test_parent_can_list_children(self):
		self.client.force_authenticate(self.parent_user)
		response = self.client.get('/api/academics/students/my-children/')
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 2)
		returned_ids = {item['id'] for item in response.data}
		self.assertEqual(returned_ids, {self.student_one.id, self.student_two.id})

	def test_parent_can_switch_child_profile(self):
		self.client.force_authenticate(self.parent_user)
		response = self.client.get('/api/academics/students/my-child-profile/', {'student_id': self.student_two.id})
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['active_student']['id'], self.student_two.id)
		self.assertEqual(response.data['children_count'], 2)
