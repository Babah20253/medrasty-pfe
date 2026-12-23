from django.contrib import admin

from notifications.models import Announcement, AnnouncementAttachment, AnnouncementDelivery, EventNotification, OTPCode, SMSLog


@admin.register(OTPCode)
class OTPCodeAdmin(admin.ModelAdmin):
    list_display = ('phone', 'purpose', 'expires_at', 'is_used', 'created_at')
    list_filter = ('purpose', 'is_used')
    search_fields = ('phone',)
    readonly_fields = ('created_at',)


@admin.register(SMSLog)
class SMSLogAdmin(admin.ModelAdmin):
    list_display = ('phone', 'purpose', 'status', 'sent_at')
    list_filter = ('purpose', 'status')
    search_fields = ('phone',)
    readonly_fields = ('sent_at',)


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ('title', 'school', 'target_audience', 'recipient_count', 'created_by', 'sent_at')
    list_filter = ('school', 'target_audience', 'sent_at')
    search_fields = ('title', 'message', 'created_by__full_name')
    readonly_fields = ('recipient_count', 'sent_at', 'created_at', 'updated_at')


@admin.register(AnnouncementAttachment)
class AnnouncementAttachmentAdmin(admin.ModelAdmin):
    list_display = ('announcement', 'attachment_type', 'original_name', 'created_at')
    list_filter = ('attachment_type',)
    search_fields = ('announcement__title', 'original_name')


@admin.register(AnnouncementDelivery)
class AnnouncementDeliveryAdmin(admin.ModelAdmin):
    list_display = ('announcement', 'recipient', 'is_read', 'read_at', 'created_at')
    list_filter = ('is_read',)
    search_fields = ('announcement__title', 'recipient__phone', 'recipient__full_name')


@admin.register(EventNotification)
class EventNotificationAdmin(admin.ModelAdmin):
    list_display = ('recipient', 'category', 'title', 'student', 'is_read', 'created_at')
    list_filter = ('category', 'is_read')
    search_fields = ('recipient__phone', 'recipient__full_name', 'title', 'message', 'student__full_name')
