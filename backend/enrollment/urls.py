from django.urls import include, path
from rest_framework.routers import DefaultRouter

from enrollment.views import EnrollmentFormViewSet, EnrollmentLinkViewSet, EnrollmentRequestViewSet, PublicEnrollmentViewSet

router = DefaultRouter()
router.register('form', EnrollmentFormViewSet, basename='enrollment-form')
router.register('links', EnrollmentLinkViewSet, basename='enrollment-links')
router.register('requests', EnrollmentRequestViewSet, basename='enrollment-requests')
router.register('public', PublicEnrollmentViewSet, basename='enrollment-public')

urlpatterns = [
    path('', include(router.urls)),
]
