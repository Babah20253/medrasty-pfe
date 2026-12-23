from django.urls import include, path
from rest_framework.routers import DefaultRouter

from operations.views import AbsenceViewSet, DirectorStatisticsViewSet, GradeViewSet, IncidentViewSet, SubjectCoefficientViewSet, SupervisorDashboardViewSet

router = DefaultRouter()
router.register('grades', GradeViewSet, basename='grades')
router.register('absences', AbsenceViewSet, basename='absences')
router.register('incidents', IncidentViewSet, basename='incidents')
router.register('subject-coefficients', SubjectCoefficientViewSet, basename='subject-coefficients')
router.register('supervisor-dashboard', SupervisorDashboardViewSet, basename='supervisor-dashboard')
router.register('director-stats', DirectorStatisticsViewSet, basename='director-stats')

urlpatterns = [
    path('', include(router.urls)),
]
