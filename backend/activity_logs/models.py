from django.db import models


class ActivityLog(models.Model):
	class Action(models.TextChoices):
		CREATE = 'create', 'Créer'
		UPDATE = 'update', 'Modifier'
		DELETE = 'delete', 'Supprimer'
		UPLOAD = 'upload', 'Uploader'

	user = models.ForeignKey(
		'accounts.User',
		on_delete=models.SET_NULL,
		null=True,
		related_name='activity_logs',
	)
	school = models.ForeignKey(
		'schools.School',
		on_delete=models.SET_NULL,
		null=True,
		blank=True,
		related_name='activity_logs',
	)
	action = models.CharField(max_length=10, choices=Action.choices)
	target_type = models.CharField(max_length=50)
	target_id = models.PositiveIntegerField(null=True, blank=True)
	target_name = models.CharField(max_length=255, blank=True, default='')
	detail = models.TextField(blank=True, default='')
	school_class = models.ForeignKey(
		'academics.SchoolClass', null=True, blank=True,
		on_delete=models.SET_NULL, related_name='activity_logs',
	)
	metadata = models.JSONField(default=dict, blank=True)
	ip_address = models.GenericIPAddressField(null=True, blank=True)
	created_at = models.DateTimeField(auto_now_add=True)

	class Meta:
		db_table = 'activity_logs'
		ordering = ['-created_at']
