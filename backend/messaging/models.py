from django.db import models
from django.utils import timezone

from accounts.models import User
from schools.models import School


class Message(models.Model):

    class MessageType(models.TextChoices):
        NORMAL = 'normal', 'Normal'
        URGENT = 'urgent', 'Urgent'

    class RecipientGroup(models.TextChoices):
        PARENTS = 'parents', 'Parents'
        STAFF = 'staff', 'Professeurs & Surveillants'

    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    school = models.ForeignKey(School, on_delete=models.CASCADE, related_name='messages')
    subject = models.CharField(max_length=255, blank=True, default='')
    body = models.TextField(blank=True, default='')
    message_type = models.CharField(max_length=10, choices=MessageType.choices, default=MessageType.NORMAL)
    recipient_group = models.CharField(max_length=10, choices=RecipientGroup.choices)

    # Filtres de périmètre au moment de l'envoi
    cycle_id = models.IntegerField(null=True, blank=True)
    class_id = models.IntegerField(null=True, blank=True)
    department_id = models.IntegerField(null=True, blank=True)
    specialty_id = models.IntegerField(null=True, blank=True)

    recipient_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'messages'
        ordering = ['-created_at']


class MessageAttachment(models.Model):
    message = models.ForeignKey(Message, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='messaging/attachments/')
    filename = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'message_attachments'


class MessageRecipient(models.Model):
    message = models.ForeignKey(Message, on_delete=models.CASCADE, related_name='recipients')
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'message_recipients'
        unique_together = ('message', 'recipient')
