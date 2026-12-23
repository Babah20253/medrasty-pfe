from datetime import date

from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase

from academics.models import AcademicYear, CycleLevel, DepartmentSpecialty, Level, SchoolClass, Student, StudyCycle, Subject, UniversityDepartment
from accounts.models import ParentProfile, SupervisorProfile, User
from notifications.models import AnnouncementDelivery, EventNotification
from operations.models import Absence, Grade, Incident
from accounts.models import TeacherProfile
from schools.models import School


class AnnouncementSupervisorTests(APITestCase):
	def setUp(self):
		self.school = School.objects.create(
			name='Ecole Notifications',
			code='SCH-N1',
			address='Nouakchott',
			phone='21230601',
			school_type=School.SchoolType.SCHOOL,
		)
		self.school_year = AcademicYear.objects.filter(school=self.school, is_active=True).first()
		self.school_level = Level.objects.create(name='6eme', order=1, school_cycle=Level.SchoolCycle.COLLEGE)
		self.school_class = SchoolClass.objects.create(
			school=self.school,
			level=self.school_level,
			academic_year=self.school_year,
			name='6A',
		)

		self.supervisor_user = User.objects.create_user(
			phone='31230601',
			password='secret123',
			role=User.Role.SUPERVISOR,
			full_name='Supervisor Ecole',
		)
		SupervisorProfile.objects.create(user=self.supervisor_user, school=self.school)

		self.student_school = self._create_school_student('Eleve Test', '41230601', call_number=3)
		self.student_school_2 = self._create_school_student('Eleve Deux', '41230602', call_number=4)

		self.university = School.objects.create(
			name='Universite Notifications',
			code='UNI-N1',
			address='Nouakchott',
			phone='21230611',
			school_type=School.SchoolType.UNIVERSITY,
		)
		self.university_year = AcademicYear.objects.filter(school=self.university, is_active=True).first()
		self.department = UniversityDepartment.objects.create(university=self.university, name='Informatique')
		self.specialty = DepartmentSpecialty.objects.create(department=self.department, name='IA')
		self.cycle = StudyCycle.objects.create(name='Licence Notifications')
		self.cycle_level = CycleLevel.objects.create(cycle=self.cycle, name='L3', order=3)
		self.university_level = Level.objects.create(name='L3', order=3, school_cycle=Level.SchoolCycle.UNIVERSITY)
		self.university_class = SchoolClass.objects.create(
			school=self.university,
			level=self.university_level,
			academic_year=self.university_year,
			department=self.department,
			specialty=self.specialty,
			cycle=self.cycle,
			cycle_level=self.cycle_level,
			name='L3-IA-A',
		)

		self.university_supervisor_user = User.objects.create_user(
			phone='31230611',
			password='secret123',
			role=User.Role.SUPERVISOR,
			full_name='Supervisor Universite',
		)
		SupervisorProfile.objects.create(user=self.university_supervisor_user, school=self.university)

		self.student_university = self._create_university_student('Etudiant IA', '42230611', registration_number='2026-L3-0001')
		self.student_university_2 = self._create_university_student('Etudiant Data', '42230612', registration_number='2026-L3-0002')

	def _create_school_student(self, full_name, phone, call_number):
		parent_user = User.objects.create_user(phone=phone, password='secret123', role=User.Role.PARENT, full_name=full_name)
		parent_profile = ParentProfile.objects.create(user=parent_user, school=self.school)
		return Student.objects.create(
			school=self.school,
			parent=parent_profile,
			current_class=self.school_class,
			academic_year=self.school_year,
			full_name=full_name,
			gender=Student.Gender.MALE,
			birth_date=date(2012, 1, 1),
			registration_number='',
			call_number=call_number,
		)

	def _create_university_student(self, full_name, phone, registration_number):
		parent_user = User.objects.create_user(phone=phone, password='secret123', role=User.Role.PARENT, full_name=full_name)
		parent_profile = ParentProfile.objects.create(user=parent_user, school=self.university)
		return Student.objects.create(
			school=self.university,
			parent=parent_profile,
			current_class=self.university_class,
			academic_year=self.university_year,
			specialty=self.specialty,
			full_name=full_name,
			gender=Student.Gender.FEMALE,
			birth_date=date(2004, 2, 2),
			registration_number=registration_number,
		)

	def test_school_supervisor_can_preview_and_search_students_by_call_number(self):
		self.client.force_authenticate(self.supervisor_user)

		preview = self.client.post(
			'/api/notifications/announcements/preview/',
			{
				'school_cycle': Level.SchoolCycle.COLLEGE,
				'level': self.school_level.id,
				'school_class': self.school_class.id,
			},
			format='json',
		)
		self.assertEqual(preview.status_code, status.HTTP_200_OK, preview.data)
		self.assertEqual(preview.data['recipient_count'], 2)

		search = self.client.get(
			'/api/notifications/announcements/search-students/',
			{
				'school_cycle': Level.SchoolCycle.COLLEGE,
				'level': self.school_level.id,
				'school_class': self.school_class.id,
				'q': '3',
			},
		)
		self.assertEqual(search.status_code, status.HTTP_200_OK, search.data)
		self.assertEqual(len(search.data), 1)
		self.assertEqual(search.data[0]['id'], self.student_school.id)
		self.assertEqual(search.data[0]['call_number'], 3)

	def test_school_supervisor_create_announcement_delivers_to_single_student_parent(self):
		self.client.force_authenticate(self.supervisor_user)

		image = SimpleUploadedFile('note.jpg', b'fake-image-bytes', content_type='image/jpeg')
		doc = SimpleUploadedFile('note.pdf', b'%PDF-1.4 fake-pdf', content_type='application/pdf')
		response = self.client.post(
			'/api/notifications/announcements/',
			{
				'title': 'Dossier incomplet',
				'message': 'Merci de completer les documents.',
				'school_cycle': Level.SchoolCycle.COLLEGE,
				'level': self.school_level.id,
				'school_class': self.school_class.id,
				'student': self.student_school.id,
				'images': [image],
				'documents': [doc],
			},
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
		self.assertEqual(response.data['recipient_count'], 1)
		self.assertEqual(len(response.data['attachments']), 2)

		deliveries = AnnouncementDelivery.objects.filter(announcement_id=response.data['id'])
		self.assertEqual(deliveries.count(), 1)
		self.assertEqual(deliveries.first().recipient_id, self.student_school.parent.user_id)

		self.client.force_authenticate(self.student_school.parent.user)
		inbox = self.client.get('/api/notifications/inbox/')
		self.assertEqual(inbox.status_code, status.HTTP_200_OK)
		self.assertEqual(inbox.data['count'], 1)
		self.assertEqual(len(inbox.data['results'][0]['announcement']['attachments']), 2)

	def test_supervisor_cannot_target_student_from_other_establishment(self):
		self.client.force_authenticate(self.supervisor_user)
		response = self.client.post(
			'/api/notifications/announcements/preview/',
			{
				'student': self.student_university.id,
			},
			format='json',
		)
		self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

	def test_university_supervisor_can_search_by_registration_number_and_create(self):
		self.client.force_authenticate(self.university_supervisor_user)

		search = self.client.get(
			'/api/notifications/announcements/search-students/',
			{
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'school_class': self.university_class.id,
				'q': '2026-L3-0001',
			},
		)
		self.assertEqual(search.status_code, status.HTTP_200_OK, search.data)
		self.assertEqual(len(search.data), 1)
		self.assertEqual(search.data[0]['id'], self.student_university.id)

		create = self.client.post(
			'/api/notifications/announcements/',
			{
				'title': 'Convocation administrative',
				'message': 'Veuillez vous presenter au service de scolarite.',
				'target_audience': 'students',
				'department': self.department.id,
				'specialty': self.specialty.id,
				'cycle': self.cycle.id,
				'cycle_level': self.cycle_level.id,
				'school_class': self.university_class.id,
				'student': self.student_university.id,
			},
			format='json',
		)
		self.assertEqual(create.status_code, status.HTTP_201_CREATED, create.data)
		self.assertEqual(create.data['recipient_count'], 1)

	def test_announcement_history_supports_search_and_pagination(self):
		self.client.force_authenticate(self.supervisor_user)
		for idx in range(3):
			response = self.client.post(
				'/api/notifications/announcements/',
				{
					'title': f'Annonce {idx}',
					'message': 'Message general',
				},
				format='json',
			)
			self.assertEqual(response.status_code, status.HTTP_201_CREATED)

		list_page = self.client.get('/api/notifications/announcements/', {'q': 'Annonce', 'page': 1, 'page_size': 2})
		self.assertEqual(list_page.status_code, status.HTTP_200_OK)
		self.assertEqual(list_page.data['count'], 3)
		self.assertEqual(len(list_page.data['results']), 2)

	def test_parent_receives_event_notifications_for_grade_absence_incident(self):
		teacher_user = User.objects.create_user(
			phone='32230621',
			password='secret123',
			role=User.Role.TEACHER,
			full_name='Prof Notif',
		)
		teacher_profile = TeacherProfile.objects.create(user=teacher_user, school=self.school)
		subject = Subject.objects.create(name='Histoire')

		Grade.objects.create(
			student=self.student_school,
			subject=subject,
			academic_year=self.school_year,
			period=None,
			type=Grade.GradeType.TEST,
			test_number=Grade.TestNumber.FIRST,
			value='12',
			entered_by=teacher_profile,
		)
		Absence.objects.create(
			student=self.student_school,
			date=date(2026, 5, 20),
			recorded_by=self.supervisor_user.supervisor_profile,
			is_justified=False,
		)
		Incident.objects.create(
			student=self.student_school,
			recorded_by=self.supervisor_user.supervisor_profile,
			title='Retard',
			description='Arrivee tardive',
			severity=Incident.Severity.LOW,
			date=date(2026, 5, 20),
		)

		notifications = EventNotification.objects.filter(recipient=self.student_school.parent.user)
		self.assertEqual(notifications.count(), 3)

		self.client.force_authenticate(self.student_school.parent.user)
		response = self.client.get('/api/notifications/event-notifications/')
		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['count'], 3)
