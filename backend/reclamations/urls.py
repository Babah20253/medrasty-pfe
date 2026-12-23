from django.urls import path

from reclamations.views import ParentTicketViewSet, ReclamationSettingsViewSet, SecretaryTicketViewSet

parent = ParentTicketViewSet.as_view({
    'get': 'list',
    'post': 'create',
})
parent_detail = ParentTicketViewSet.as_view({
    'get': 'retrieve',
    'delete': 'destroy',
})
parent_reply = ParentTicketViewSet.as_view({'post': 'reply'})

secretary = SecretaryTicketViewSet.as_view({
    'get': 'list',
})
secretary_detail = SecretaryTicketViewSet.as_view({
    'get': 'retrieve',
    'delete': 'destroy',
})
secretary_reply = SecretaryTicketViewSet.as_view({'post': 'reply'})
secretary_resolve = SecretaryTicketViewSet.as_view({'post': 'resolve'})
secretary_close = SecretaryTicketViewSet.as_view({'post': 'close'})
secretary_assign = SecretaryTicketViewSet.as_view({'post': 'assign'})
secretary_block = SecretaryTicketViewSet.as_view({'post': 'block_parent'})
secretary_unblock = SecretaryTicketViewSet.as_view({'post': 'unblock_parent'})
secretary_enable_chat = SecretaryTicketViewSet.as_view({'post': 'enable_chat'})
secretary_disable_chat = SecretaryTicketViewSet.as_view({'post': 'disable_chat'})

settings_view = ReclamationSettingsViewSet.as_view({
    'get': 'list',
    'post': 'create',
})

urlpatterns = [
    # Parent
    path('parent/tickets/', parent, name='parent-tickets'),
    path('parent/tickets/<int:pk>/', parent_detail, name='parent-ticket-detail'),
    path('parent/tickets/<int:pk>/reply/', parent_reply, name='parent-ticket-reply'),

    # Secretary / Director
    path('secretary/tickets/', secretary, name='secretary-tickets'),
    path('secretary/tickets/<int:pk>/', secretary_detail, name='secretary-ticket-detail'),
    path('secretary/tickets/<int:pk>/reply/', secretary_reply, name='secretary-ticket-reply'),
    path('secretary/tickets/<int:pk>/resolve/', secretary_resolve, name='secretary-ticket-resolve'),
    path('secretary/tickets/<int:pk>/close/', secretary_close, name='secretary-ticket-close'),
    path('secretary/tickets/<int:pk>/assign/', secretary_assign, name='secretary-ticket-assign'),
    path('secretary/tickets/<int:pk>/block-parent/', secretary_block, name='secretary-ticket-block'),
    path('secretary/tickets/<int:pk>/unblock-parent/', secretary_unblock, name='secretary-ticket-unblock'),
    path('secretary/tickets/<int:pk>/enable-chat/', secretary_enable_chat, name='secretary-ticket-enable-chat'),
    path('secretary/tickets/<int:pk>/disable-chat/', secretary_disable_chat, name='secretary-ticket-disable-chat'),

    # Settings
    path('settings/', settings_view, name='reclamation-settings'),
]
