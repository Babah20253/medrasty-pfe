from django.urls import include, path
from rest_framework.routers import DefaultRouter

from notifications.views import AnnouncementInboxViewSet, AnnouncementViewSet, EventNotificationViewSet, OTPViewSet, TeacherMessageViewSet

router = DefaultRouter()
router.register('otp', OTPViewSet, basename='otp')
router.register('announcements', AnnouncementViewSet, basename='announcements')
router.register('inbox', AnnouncementInboxViewSet, basename='inbox')
router.register('event-notifications', EventNotificationViewSet, basename='event-notifications')
router.register('teacher-messages', TeacherMessageViewSet, basename='teacher-messages')

urlpatterns = [
    path('', include(router.urls)),
]
