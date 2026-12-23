from django.db import models


class OTPCode(models.Model):
	class Purpose(models.TextChoices):
		PASSWORD_RESET = 'password_reset', 'Password Reset'
		PHONE_CHANGE = 'phone_change', 'Phone Change'

	phone = models.CharField(max_length=20)
	code = models.CharField(max_length=6)
	purpose = models.CharField(max_length=30, choices=Purpose.choices)
	expires_at = models.DateTimeField()
	is_used = models.BooleanField(default=False)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'otp_codes'


class SMSLog(models.Model):
	class Purpose(models.TextChoices):
		OTP = 'otp', 'OTP'

	class Status(models.TextChoices):
		PENDING = 'pending', 'Pending'
		SENT = 'sent', 'Sent'
		FAILED = 'failed', 'Failed'

	phone = models.CharField(max_length=20)
	message = models.TextField()
	purpose = models.CharField(max_length=20, choices=Purpose.choices)
	status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
	sent_at = models.DateTimeField(blank=True, null=True)
	failure_reason = models.TextField(blank=True)

	class Meta:
		db_table = 'sms_logs'


class Announcement(models.Model):
	class TargetAudience(models.TextChoices):
		PARENTS = 'parents', 'Parents'
		STUDENTS = 'students', 'Students'
		BOTH = 'both', 'Both'

	school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='announcements')
	created_by = models.ForeignKey('accounts.User', on_delete=models.PROTECT, related_name='created_announcements')
	title = models.CharField(max_length=255)
	message = models.TextField()
	target_audience = models.CharField(max_length=20, choices=TargetAudience.choices, default=TargetAudience.PARENTS)

	# Optional targeting filters.
	school_cycle = models.CharField(max_length=20, blank=True, default='')
	level = models.ForeignKey('academics.Level', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	department = models.ForeignKey('academics.UniversityDepartment', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	specialty = models.ForeignKey('academics.DepartmentSpecialty', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	cycle = models.ForeignKey('academics.StudyCycle', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	cycle_level = models.ForeignKey('academics.CycleLevel', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	school_class = models.ForeignKey('academics.SchoolClass', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	student = models.ForeignKey('academics.Student', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)
	structured_subject = models.ForeignKey('academics.StructuredSubject', on_delete=models.PROTECT, related_name='announcements', blank=True, null=True)

	is_urgent = models.BooleanField(default=False)
	recipient_count = models.PositiveIntegerField(default=0)
	push_ready = models.BooleanField(default=False)
	sent_at = models.DateTimeField(auto_now_add=True)
	created_at = models.DateTimeField(auto_now_add=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		db_table = 'announcements'
		ordering = ['-created_at', '-id']


class AnnouncementAttachment(models.Model):
	class AttachmentType(models.TextChoices):
		IMAGE = 'image', 'Image'
		PDF = 'pdf', 'PDF'

	announcement = models.ForeignKey(Announcement, on_delete=models.CASCADE, related_name='attachments')
	file = models.FileField(upload_to='announcements/attachments/')
	original_name = models.CharField(max_length=255, blank=True, default='')
	attachment_type = models.CharField(max_length=20, choices=AttachmentType.choices)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'announcement_attachments'
		ordering = ['id']


class AnnouncementDelivery(models.Model):
	announcement = models.ForeignKey(Announcement, on_delete=models.CASCADE, related_name='deliveries')
	recipient = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='announcement_deliveries')
	is_read = models.BooleanField(default=False)
	read_at = models.DateTimeField(blank=True, null=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'announcement_deliveries'
		constraints = [
			models.UniqueConstraint(fields=['announcement', 'recipient'], name='unique_announcement_delivery_per_recipient'),
		]
		ordering = ['-created_at', '-id']


class EventNotification(models.Model):
	class Category(models.TextChoices):
		GRADE = 'grade', 'Grade'
		ABSENCE = 'absence', 'Absence'
		INCIDENT = 'incident', 'Incident'
		ADMIN = 'admin', 'Admin'

	recipient = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='event_notifications')
	student = models.ForeignKey('academics.Student', on_delete=models.CASCADE, related_name='event_notifications', blank=True, null=True)
	category = models.CharField(max_length=20, choices=Category.choices)
	title = models.CharField(max_length=255)
	message = models.TextField()
	metadata = models.JSONField(default=dict, blank=True)
	teacher_name = models.CharField(max_length=255, blank=True, default='')
	is_read = models.BooleanField(default=False)
	read_at = models.DateTimeField(blank=True, null=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'event_notifications'
		ordering = ['-created_at', '-id']
