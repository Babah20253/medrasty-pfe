from django.contrib import admin

from reclamations.models import ReclamationSettings, Ticket, TicketAttachment, TicketMessage


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = ['reference', 'parent', 'student', 'ticket_type', 'status', 'school', 'created_at']
    list_filter = ['status', 'ticket_type', 'school']
    search_fields = ['reference', 'subject', 'parent__full_name']
    readonly_fields = ['reference', 'created_at', 'updated_at']


@admin.register(TicketMessage)
class TicketMessageAdmin(admin.ModelAdmin):
    list_display = ['ticket', 'sender', 'created_at']
    search_fields = ['ticket__reference', 'sender__full_name']


@admin.register(TicketAttachment)
class TicketAttachmentAdmin(admin.ModelAdmin):
    list_display = ['message', 'attachment_type', 'original_name', 'created_at']


@admin.register(ReclamationSettings)
class ReclamationSettingsAdmin(admin.ModelAdmin):
    list_display = ['school', 'is_enabled', 'updated_at']
