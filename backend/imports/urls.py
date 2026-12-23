from django.urls import path
from .views import ImportPreviewView, ImportExecuteView

urlpatterns = [
    path('preview/',  ImportPreviewView.as_view(),  name='import-preview'),
    path('execute/',  ImportExecuteView.as_view(),  name='import-execute'),
]
