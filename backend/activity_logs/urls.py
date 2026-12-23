from django.urls import include, path
from rest_framework.routers import DefaultRouter

from activity_logs.views import ActivityLogViewSet

router = DefaultRouter()
router.register('', ActivityLogViewSet, basename='activity-logs')

urlpatterns = [
    path('', include(router.urls)),
]
