from django.urls import include, path
from rest_framework.routers import DefaultRouter

from schools.views import SchoolDocumentViewSet, SchoolViewSet

router = DefaultRouter()
router.register('', SchoolViewSet, basename='schools')

doc_router = DefaultRouter()
doc_router.register('', SchoolDocumentViewSet, basename='school-documents')

urlpatterns = [
    path('documents/', include(doc_router.urls)),
    path('', include(router.urls)),
]
