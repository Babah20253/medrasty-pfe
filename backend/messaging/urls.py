from django.urls import path

from messaging.views import InboxViewSet, SecretaryMessageViewSet

secretary_list = SecretaryMessageViewSet.as_view({'get': 'list', 'post': 'create'})
secretary_search = SecretaryMessageViewSet.as_view({'get': 'search_recipients'})

inbox_list = InboxViewSet.as_view({'get': 'list'})
inbox_detail = InboxViewSet.as_view({'get': 'retrieve'})

urlpatterns = [
    # Secrétaire / Directeur
    path('secretary/', secretary_list, name='secretary-messages'),
    path('secretary/search-recipients/', secretary_search, name='secretary-search-recipients'),

    # Inbox (profs, surveillants, parents)
    path('inbox/', inbox_list, name='inbox-list'),
    path('inbox/<int:pk>/', inbox_detail, name='inbox-detail'),
]
