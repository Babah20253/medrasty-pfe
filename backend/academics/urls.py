from django.urls import include, path
from rest_framework.routers import DefaultRouter

from academics.views import (
    AcademicModuleViewSet,
    AcademicStructureMetadataViewSet,
    AcademicYearViewSet,
    ClassChangeRequestViewSet,
    ClassViewSet,
    CycleLevelViewSet,
    DepartmentSpecialtyViewSet,
    LevelPeriodViewSet,
    LevelViewSet,
    SchoolDirectorDashboardViewSet,
    SecretaryDashboardViewSet,
    StructuredSubjectViewSet,
    StudyCycleViewSet,
    StudentViewSet,
    StudentDocumentViewSet,
    SubjectViewSet,
    SpecialtyChangeRequestViewSet,
    TeachingAssignmentViewSet,
    UniversityDirectorDashboardViewSet,
    UniversityDepartmentViewSet,
)

router = DefaultRouter()
router.register('academic-years', AcademicYearViewSet, basename='academic-years')
router.register('levels', LevelViewSet, basename='levels')
router.register('subjects', SubjectViewSet, basename='subjects')
router.register('classes', ClassViewSet, basename='classes')
router.register('students', StudentViewSet, basename='students')
router.register('student-documents', StudentDocumentViewSet, basename='student-documents')
router.register('teaching-assignments', TeachingAssignmentViewSet, basename='teaching-assignments')
router.register('class-change-requests', ClassChangeRequestViewSet, basename='class-change-requests')
router.register('specialty-change-requests', SpecialtyChangeRequestViewSet, basename='specialty-change-requests')
router.register('study-cycles', StudyCycleViewSet, basename='study-cycles')
router.register('cycle-levels', CycleLevelViewSet, basename='cycle-levels')
router.register('level-periods', LevelPeriodViewSet, basename='level-periods')
router.register('university-departments', UniversityDepartmentViewSet, basename='university-departments')
router.register('department-specialties', DepartmentSpecialtyViewSet, basename='department-specialties')
router.register('academic-modules', AcademicModuleViewSet, basename='academic-modules')
router.register('structured-subjects', StructuredSubjectViewSet, basename='structured-subjects')
router.register('academic-structure', AcademicStructureMetadataViewSet, basename='academic-structure')
router.register('university-director-dashboard', UniversityDirectorDashboardViewSet, basename='university-director-dashboard')
router.register('school-director-dashboard', SchoolDirectorDashboardViewSet, basename='school-director-dashboard')
router.register('secretary-dashboard', SecretaryDashboardViewSet, basename='secretary-dashboard')

urlpatterns = [
    path('', include(router.urls)),
]
