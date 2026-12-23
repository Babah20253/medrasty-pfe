"""
Tests complets pour la nouvelle structure académique centralisée (SuperAdmin Only)
"""

from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

from accounts.models import DirectorProfile
from academics.models import (
    StudyCycle, CycleLevel, LevelPeriod,
    UniversityDepartment, DepartmentSpecialty, AcademicModule, StructuredSubject
)
from schools.models import School

User = get_user_model()


class AcademicStructureTestBase(TestCase):
    """Base test class with common setup"""

    def setUp(self):
        """Set up test data and clients"""
        self.client = APIClient()

        # Create SuperAdmin
        self.superadmin = User.objects.create_user(
            full_name="Super Admin",
            phone="20123456",
            role=User.Role.SUPERADMIN,
            password="SuperPass@123"
        )

        # Create Regular School
        self.school = School.objects.create(
            name="École Test",
            code="ETEST001",
            address="Test Address",
            school_type=School.SchoolType.SCHOOL
        )

        # Create Director
        self.director_user = User.objects.create_user(
            full_name="Director Test",
            phone="30123456",
            role=User.Role.DIRECTOR,
            password="DirectPass@123"
        )
        DirectorProfile.objects.create(user=self.director_user, school=self.school)

        # Create University
        self.university = School.objects.create(
            name="ISCAE",
            code="ISCAE001",
            address="Université, Nouakchott",
            school_type=School.SchoolType.UNIVERSITY
        )

        # Get auth tokens
        response = self.client.post('/api/accounts/login/', {
            'phone': '20123456',
            'password': 'SuperPass@123'
        })
        self.superadmin_token = response.data.get('access')

        response = self.client.post('/api/accounts/login/', {
            'phone': '30123456',
            'password': 'DirectPass@123'
        })
        self.director_token = response.data.get('access')

    def auth_superadmin(self):
        """Set SuperAdmin authorization header"""
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.superadmin_token}')

    def auth_director(self):
        """Set Director authorization header"""
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.director_token}')


class StudyCycleTests(AcademicStructureTestBase):
    """Tests for StudyCycle model"""

    def test_superadmin_can_create_cycle(self):
        """SuperAdmin should be able to create study cycles"""
        self.auth_superadmin()

        data = {'name': 'Licence'}
        response = self.client.post('/api/academics/study-cycles/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Licence')
        self.assertTrue(StudyCycle.objects.filter(name='Licence').exists())

    def test_director_cannot_create_cycle(self):
        """Director should NOT be able to create study cycles"""
        self.auth_director()

        data = {'name': 'Master'}
        response = self.client.post('/api/academics/study-cycles/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_superadmin_can_list_cycles(self):
        """SuperAdmin can list all study cycles"""
        self.auth_superadmin()

        # Create cycles
        StudyCycle.objects.create(name='Collège')
        StudyCycle.objects.create(name='Lycée')
        StudyCycle.objects.create(name='Licence')

        response = self.client.get('/api/academics/study-cycles/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # L'API renvoie une liste simple (sans pagination)
        self.assertGreaterEqual(len(response.data), 3)

    def test_superadmin_can_delete_cycle(self):
        """SuperAdmin should be able to delete study cycles"""
        self.auth_superadmin()

        cycle = StudyCycle.objects.create(name='To Delete')
        response = self.client.delete(f'/api/academics/study-cycles/{cycle.id}/')

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(StudyCycle.objects.filter(id=cycle.id).exists())


class CycleLevelTests(AcademicStructureTestBase):
    """Tests for CycleLevel model"""

    def setUp(self):
        super().setUp()
        self.cycle = StudyCycle.objects.create(name='Collège')

    def test_superadmin_can_create_level(self):
        """SuperAdmin should be able to create cycle levels"""
        self.auth_superadmin()

        data = {'cycle': self.cycle.id, 'name': '1ère année', 'order': 1}
        response = self.client.post('/api/academics/cycle-levels/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], '1ère année')

    def test_duplicate_level_name_in_same_cycle_rejected(self):
        """Cannot create two levels with same name in same cycle"""
        self.auth_superadmin()

        # Create first level
        CycleLevel.objects.create(cycle=self.cycle, name='1ère année', order=1)

        # Try to create duplicate
        data = {'cycle': self.cycle.id, 'name': '1ère année', 'order': 2}
        response = self.client.post('/api/academics/cycle-levels/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_same_level_name_different_cycles_allowed(self):
        """Same level name in different cycles should be allowed"""
        self.auth_superadmin()

        cycle2 = StudyCycle.objects.create(name='Lycée')

        # Create level in cycle1
        CycleLevel.objects.create(cycle=self.cycle, name='1ère année', order=1)

        # Create level with same name in cycle2
        data = {'cycle': cycle2.id, 'name': '1ère année', 'order': 1}
        response = self.client.post('/api/academics/cycle-levels/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_director_cannot_create_level(self):
        """Director should NOT be able to create levels"""
        self.auth_director()

        data = {'cycle': self.cycle.id, 'name': '2ème année', 'order': 2}
        response = self.client.post('/api/academics/cycle-levels/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class LevelPeriodBootstrapTests(AcademicStructureTestBase):
    """Tests for LevelPeriod bootstrap endpoints"""

    def setUp(self):
        super().setUp()
        self.cycle = StudyCycle.objects.create(name='Collège')
        self.level = CycleLevel.objects.create(cycle=self.cycle, name='1ère année', order=1)

    def test_bootstrap_semesters_creates_periods(self):
        """Bootstrap semesters should create S1, S2, etc."""
        self.auth_superadmin()

        data = {'level_id': self.level.id, 'count': 2}
        response = self.client.post('/api/academics/level-periods/bootstrap-semesters/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['type'], 'semester')
        self.assertEqual(response.data['created'], 2)
        self.assertEqual(len(response.data['periods']), 2)
        self.assertEqual(response.data['periods'][0]['name'], 'S1')
        self.assertEqual(response.data['periods'][1]['name'], 'S2')

    def test_bootstrap_trimesters_creates_periods(self):
        """Bootstrap trimesters should create T1, T2, T3"""
        self.auth_superadmin()

        data = {'level_id': self.level.id, 'count': 3}
        response = self.client.post('/api/academics/level-periods/bootstrap-trimesters/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['type'], 'trimester')
        self.assertEqual(response.data['created'], 3)
        self.assertEqual(len(response.data['periods']), 3)
        self.assertEqual(response.data['periods'][0]['name'], 'T1')
        self.assertEqual(response.data['periods'][1]['name'], 'T2')
        self.assertEqual(response.data['periods'][2]['name'], 'T3')

    def test_bootstrap_with_invalid_level(self):
        """Bootstrap with non-existent level should fail"""
        self.auth_superadmin()

        data = {'level_id': 999, 'count': 2}
        response = self.client.post('/api/academics/level-periods/bootstrap-semesters/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_bootstrap_with_missing_parameters(self):
        """Bootstrap with missing parameters should fail"""
        self.auth_superadmin()

        data = {}  # Missing level_id and count
        response = self.client.post('/api/academics/level-periods/bootstrap-semesters/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_director_cannot_bootstrap_periods(self):
        """Director should NOT be able to bootstrap periods"""
        self.auth_director()

        data = {'level_id': self.level.id, 'count': 2}
        response = self.client.post('/api/academics/level-periods/bootstrap-semesters/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class UniversityDepartmentTests(AcademicStructureTestBase):
    """Tests for UniversityDepartment model"""

    def test_superadmin_can_create_department(self):
        """SuperAdmin should be able to create university departments"""
        self.auth_superadmin()

        data = {'university': self.university.id, 'name': 'Informatique'}
        response = self.client.post('/api/academics/university-departments/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Informatique')

    def test_department_requires_university_school_type(self):
        """Department must belong to a university school type"""
        self.auth_superadmin()

        data = {'university': self.school.id, 'name': 'Invalid Department'}
        response = self.client.post('/api/academics/university-departments/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_director_cannot_create_department(self):
        """Director should NOT be able to create departments"""
        self.auth_director()

        data = {'university': self.university.id, 'name': 'Médecine'}
        response = self.client.post('/api/academics/university-departments/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class DepartmentSpecialtyTests(AcademicStructureTestBase):
    """Tests for DepartmentSpecialty model"""

    def setUp(self):
        super().setUp()
        self.department = UniversityDepartment.objects.create(
            university=self.university,
            name='Informatique'
        )

    def test_superadmin_can_create_specialty(self):
        """SuperAdmin should be able to create department specialties"""
        self.auth_superadmin()

        data = {'department': self.department.id, 'name': 'Génie Logiciel'}
        response = self.client.post('/api/academics/department-specialties/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Génie Logiciel')

    def test_director_cannot_create_specialty(self):
        """Director should NOT be able to create specialties"""
        self.auth_director()

        data = {'department': self.department.id, 'name': 'Réseaux'}
        response = self.client.post('/api/academics/department-specialties/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class AcademicModuleTests(AcademicStructureTestBase):
    """Tests for AcademicModule model"""

    def setUp(self):
        super().setUp()
        self.cycle = StudyCycle.objects.create(name='Licence')
        self.level = CycleLevel.objects.create(cycle=self.cycle, name='L1', order=1)
        self.period = LevelPeriod.objects.create(
            level=self.level,
            name='S1',
            period_type=LevelPeriod.PeriodType.SEMESTER,
            order=1
        )
        self.department = UniversityDepartment.objects.create(
            university=self.university,
            name='Informatique'
        )
        self.specialty = DepartmentSpecialty.objects.create(
            department=self.department,
            name='Génie Logiciel'
        )

    def test_superadmin_can_create_module(self):
        """SuperAdmin should be able to create academic modules"""
        self.auth_superadmin()

        data = {
            'specialty': self.specialty.id,
            'level': self.level.id,
            'period': self.period.id,
            'name': 'Programmation Objet'
        }
        response = self.client.post('/api/academics/academic-modules/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Programmation Objet')

    def test_module_period_must_belong_to_level(self):
        """Module period must belong to the selected level"""
        self.auth_superadmin()

        # Create different level and period
        level2 = CycleLevel.objects.create(cycle=self.cycle, name='L2', order=2)
        period2 = LevelPeriod.objects.create(
            level=level2,
            name='S1',
            period_type=LevelPeriod.PeriodType.SEMESTER,
            order=1
        )

        data = {
            'specialty': self.specialty.id,
            'level': self.level.id,
            'period': period2.id,  # Period from different level
            'name': 'Invalid Module'
        }
        response = self.client.post('/api/academics/academic-modules/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_director_cannot_create_module(self):
        """Director should NOT be able to create modules"""
        self.auth_director()

        data = {
            'specialty': self.specialty.id,
            'level': self.level.id,
            'period': self.period.id,
            'name': 'Algorithmique'
        }
        response = self.client.post('/api/academics/academic-modules/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class StructuredSubjectSchoolModeTests(AcademicStructureTestBase):
    """Tests for StructuredSubject in school mode"""

    def setUp(self):
        super().setUp()
        self.cycle = StudyCycle.objects.create(name='Collège')
        self.level = CycleLevel.objects.create(cycle=self.cycle, name='1ère année', order=1)
        self.period = LevelPeriod.objects.create(
            level=self.level,
            name='S1',
            period_type=LevelPeriod.PeriodType.SEMESTER,
            order=1
        )

    def test_superadmin_can_create_school_subject(self):
        """SuperAdmin should be able to create school mode subjects"""
        self.auth_superadmin()

        data = {
            'mode': 'school',
            'cycle': self.cycle.id,
            'level': self.level.id,
            'period': self.period.id,
            'name': 'Mathématiques',
            'coefficient': 4.0,
            'is_active': True
        }
        response = self.client.post('/api/academics/structured-subjects/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Mathématiques')
        self.assertEqual(response.data['mode'], 'school')

    def test_school_mode_rejects_university_fields(self):
        """School mode subject should reject university-specific fields"""
        self.auth_superadmin()

        data = {
            'mode': 'school',
            'cycle': self.cycle.id,
            'level': self.level.id,
            'period': self.period.id,
            'university': self.university.id,
            'name': 'Bad Subject',
            'coefficient': 2.0
        }
        response = self.client.post('/api/academics/structured-subjects/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_director_cannot_create_subject(self):
        """Director should NOT be able to create subjects"""
        self.auth_director()

        data = {
            'mode': 'school',
            'cycle': self.cycle.id,
            'level': self.level.id,
            'period': self.period.id,
            'name': 'Français',
            'coefficient': 3.0
        }
        response = self.client.post('/api/academics/structured-subjects/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class StructuredSubjectUniversityModeTests(AcademicStructureTestBase):
    """Tests for StructuredSubject in university mode"""

    def setUp(self):
        super().setUp()
        self.cycle = StudyCycle.objects.create(name='Licence')
        self.level = CycleLevel.objects.create(cycle=self.cycle, name='L1', order=1)
        self.period = LevelPeriod.objects.create(
            level=self.level,
            name='S1',
            period_type=LevelPeriod.PeriodType.SEMESTER,
            order=1
        )
        self.department = UniversityDepartment.objects.create(
            university=self.university,
            name='Informatique'
        )
        self.specialty = DepartmentSpecialty.objects.create(
            department=self.department,
            name='Génie Logiciel'
        )
        self.module = AcademicModule.objects.create(
            specialty=self.specialty,
            level=self.level,
            period=self.period,
            name='Programmation'
        )

    def test_superadmin_can_create_university_subject(self):
        """SuperAdmin should be able to create university mode subjects"""
        self.auth_superadmin()

        data = {
            'mode': 'university',
            'cycle': self.cycle.id,
            'level': self.level.id,
            'period': self.period.id,
            'university': self.university.id,
            'department': self.department.id,
            'specialty': self.specialty.id,
            'module': self.module.id,
            'name': 'Algorithmique',
            'coefficient': 3.5,
            'is_active': True
        }
        response = self.client.post('/api/academics/structured-subjects/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Algorithmique')
        self.assertEqual(response.data['mode'], 'university')

    def test_university_mode_requires_all_hierarchy_fields(self):
        """University mode subject must have all hierarchy fields"""
        self.auth_superadmin()

        data = {
            'mode': 'university',
            'cycle': self.cycle.id,
            'level': self.level.id,
            'period': self.period.id,
            'name': 'Incomplete Subject',
            'coefficient': 2.0
        }
        response = self.client.post('/api/academics/structured-subjects/',
                                   data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class AcademicStructureMetadataTests(AcademicStructureTestBase):
    """Tests for academic structure metadata endpoint"""

    def setUp(self):
        super().setUp()
        # Create some test data
        self.cycle = StudyCycle.objects.create(name='Collège')
        self.level = CycleLevel.objects.create(cycle=self.cycle, name='1ère année', order=1)
        self.period = LevelPeriod.objects.create(
            level=self.level,
            name='S1',
            period_type=LevelPeriod.PeriodType.SEMESTER,
            order=1
        )

    def test_metadata_school_mode(self):
        """Metadata endpoint should return school mode options"""
        self.auth_superadmin()

        response = self.client.get('/api/academics/academic-structure/form-options/?school_type=school')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['mode'], 'school')
        self.assertIn('cycles', response.data)
        self.assertIn('levels', response.data)

    def test_metadata_rejects_legacy_school_type_values(self):
        """Metadata endpoint should reject legacy school_type values"""
        self.auth_superadmin()

        response = self.client.get('/api/academics/academic-structure/form-options/?school_type=college')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('detail', response.data)

    def test_metadata_university_mode(self):
        """Metadata endpoint should return university mode options"""
        self.auth_superadmin()

        response = self.client.get('/api/academics/academic-structure/form-options/?school_type=university')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('mode', response.data)
        self.assertIn('universities', response.data)

    def test_metadata_filtered_by_cycle(self):
        """Metadata endpoint should filter levels by cycle"""
        self.auth_superadmin()

        response = self.client.get(f'/api/academics/academic-structure/form-options/?cycle_id={self.cycle.id}')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Verify levels are filtered to the cycle
        if response.data.get('levels'):
            for level in response.data['levels']:
                self.assertEqual(level['cycle'], self.cycle.id)

    def test_metadata_filtered_by_level(self):
        """Metadata endpoint should filter periods by level"""
        self.auth_superadmin()

        response = self.client.get(f'/api/academics/academic-structure/form-options/?level_id={self.level.id}')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Verify periods are filtered to the level
        if response.data.get('periods'):
            for period in response.data['periods']:
                self.assertEqual(period['level'], self.level.id)


class UniquenessConstraintTests(AcademicStructureTestBase):
    """Tests for uniqueness constraints"""

    def setUp(self):
        super().setUp()
        self.cycle = StudyCycle.objects.create(name='Collège')
        self.level = CycleLevel.objects.create(cycle=self.cycle, name='1ère année', order=1)
        self.period = LevelPeriod.objects.create(
            level=self.level,
            name='S1',
            period_type=LevelPeriod.PeriodType.SEMESTER,
            order=1
        )

    def test_duplicate_period_name_in_same_level_rejected(self):
        """Cannot create two periods with same name in same level"""
        self.auth_superadmin()

        # Second period creation should fail
        data = {
            'level': self.level.id,
            'name': 'S1',
            'period_type': LevelPeriod.PeriodType.SEMESTER,
            'order': 2
        }
        response = self.client.post('/api/academics/level-periods/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_same_period_name_different_levels_allowed(self):
        """Same period name in different levels should be allowed"""
        self.auth_superadmin()

        level2 = CycleLevel.objects.create(cycle=self.cycle, name='2ème année', order=2)

        data = {
            'level': level2.id,
            'name': 'S1',
            'period_type': LevelPeriod.PeriodType.SEMESTER,
            'order': 1
        }
        response = self.client.post('/api/academics/level-periods/', data, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
