from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from academics.models import AcademicYear
from accounts.models import DirectorProfile, User
from schools.models import School


class SchoolViewSetTests(APITestCase):
	def setUp(self):
		self.superadmin = User.objects.create_user(
			phone='21234567',
			password='secret123',
			role=User.Role.SUPERADMIN,
			is_staff=True,
		)
		self.client.force_authenticate(self.superadmin)

	def test_superadmin_can_create_institution_with_director_fields_from_spec(self):
		response = self.client.post(
			'/api/schools/',
			{
				'name': 'ISCAE',
				'code': 'ISCAE-01',
				'type': School.SchoolType.UNIVERSITY,
				'address': 'Nouakchott',
				'phone': '31234567',
				'logo': '/media/logos/iscae.png',
				'director_name': 'Directeur ISCAE',
				'director_phone': '41234567',
				'director_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED)
		self.assertEqual(response.data['type'], School.SchoolType.UNIVERSITY)
		self.assertEqual(response.data['logo'], '/media/logos/iscae.png')

		school = School.objects.get(code='ISCAE-01')
		director_profile = DirectorProfile.objects.get(school=school)
		self.assertEqual(director_profile.user.full_name, 'Directeur ISCAE')
		self.assertEqual(director_profile.user.role, User.Role.DIRECTOR)
		self.assertTrue(AcademicYear.objects.filter(school=school, is_active=True).exists())

	def test_list_supports_search_type_and_active_filters(self):
		university = School.objects.create(
			name='ISCAE',
			code='UNI-1',
			address='Nouakchott',
			phone='21234568',
			school_type=School.SchoolType.UNIVERSITY,
		)
		school = School.objects.create(
			name='Ecole Zahra',
			code='SCH-1',
			address='Rosso',
			phone='31234568',
			school_type=School.SchoolType.SCHOOL,
			is_active=False,
		)

		response = self.client.get('/api/schools/', {'search': 'ISC', 'type': School.SchoolType.UNIVERSITY})

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 1)
		self.assertEqual(response.data[0]['id'], university.id)

		response = self.client.get('/api/schools/', {'is_active': 'false'})

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(len(response.data), 1)
		self.assertEqual(response.data[0]['id'], school.id)

	def test_statistics_uses_student_relation(self):
		school = School.objects.create(
			name='Institution Test',
			code='STAT-1',
			address='Atar',
			phone='21234569',
			school_type=School.SchoolType.SCHOOL,
		)
		university = School.objects.create(
			name='University Test',
			code='STAT-2',
			address='Kiffa',
			phone='21234570',
			school_type=School.SchoolType.UNIVERSITY,
		)
		user_month_1 = User.objects.create_user(
			phone='31234571',
			password='secret123',
			role=User.Role.SECRETARY,
		)
		user_month_2 = User.objects.create_user(
			phone='31234572',
			password='secret123',
			role=User.Role.TEACHER,
		)
		now = timezone.now()
		School.objects.filter(id=school.id).update(created_at=now.replace(month=1, day=10))
		School.objects.filter(id=university.id).update(created_at=now.replace(month=2, day=10))
		User.objects.filter(id=user_month_1.id).update(created_at=now.replace(month=1, day=10))
		User.objects.filter(id=user_month_2.id).update(created_at=now.replace(month=2, day=10))

		response = self.client.get('/api/schools/statistics/')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(response.data['total_institutions'], 2)
		self.assertEqual(response.data['schools_count'], 1)
		self.assertEqual(response.data['universities_count'], 1)
		self.assertEqual(response.data['total_users'], 3)
		self.assertTrue(len(response.data['institutions_growth_by_month']) >= 2)
		self.assertTrue(all('month' in item and 'count' in item for item in response.data['institutions_growth_by_month']))
		self.assertEqual(sum(item['count'] for item in response.data['institutions_growth_by_month']), 2)
		self.assertTrue(len(response.data['users_growth_by_month']) >= 2)
		self.assertTrue(all('month' in item and 'count' in item for item in response.data['users_growth_by_month']))
		self.assertEqual(response.data['institutions_detail'][0]['id'], school.id)

	def test_create_groups_legacy_school_types_under_school(self):
		response = self.client.post(
			'/api/schools/',
			{
				'name': 'Lycee Grouped',
				'code': 'LEG-1',
				'type': 'college',
				'address': 'Nouadhibou',
				'director_name': 'Directeur Legacy',
				'director_phone': '41234568',
				'director_password': 'secret123',
			},
			format='json',
		)

		self.assertEqual(response.status_code, status.HTTP_201_CREATED)
		self.assertEqual(response.data['school_type'], School.SchoolType.SCHOOL)
		self.assertEqual(response.data['type'], School.SchoolType.SCHOOL)

	def test_superadmin_can_export_statistics_excel(self):
		School.objects.create(
			name='Export School',
			code='EXP-1',
			address='Nouakchott',
			phone='21234579',
			school_type=School.SchoolType.SCHOOL,
		)

		response = self.client.get('/api/schools/statistics/export-excel/')

		self.assertEqual(response.status_code, status.HTTP_200_OK)
		self.assertEqual(
			response['Content-Type'],
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
		)
		self.assertIn('superadmin_statistics.xlsx', response['Content-Disposition'])
