import uuid

from django.db import models


def _generate_reference():
    return uuid.uuid4().hex[:8].upper()


class ReclamationSettings(models.Model):
    school = models.OneToOneField('schools.School', on_delete=models.CASCADE, related_name='reclamation_settings')
    is_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'reclamation_settings'


class Ticket(models.Model):
    class TicketType(models.TextChoices):
        NOTE = 'note', 'Réclamation de note'
        ABSENCE = 'absence', "Réclamation d'absence"
        DOCUMENT = 'document', 'Demande de document'
        PLAINTE = 'plainte', 'Plainte'
        SUGGESTION = 'suggestion', 'Suggestion'
        AUTRE = 'autre', 'Autre'

    class Status(models.TextChoices):
        UNREAD = 'unread', 'Non lu'
        READ = 'read', 'Lu'
        RESOLVED = 'resolved', 'Résolu'
        CLOSED = 'closed', 'Fermé'

    reference = models.CharField(max_length=20, unique=True, blank=True)
    school = models.ForeignKey('schools.School', on_delete=models.CASCADE, related_name='tickets')
    parent = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='tickets')
    student = models.ForeignKey('academics.Student', on_delete=models.PROTECT, related_name='tickets', blank=True, null=True)
    ticket_type = models.CharField(max_length=20, choices=TicketType.choices)
    subject = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.UNREAD)
    is_parent_blocked = models.BooleanField(default=False)
    assigned_to = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL,
        related_name='assigned_tickets', blank=True, null=True
    )
    chat_enabled = models.BooleanField(default=False)
    chat_enabled_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL,
        related_name='chat_enabled_tickets', blank=True, null=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tickets'
        ordering = ['-created_at', '-id']

    def save(self, *args, **kwargs):
        if not self.reference:
            self.reference = _generate_reference()
        super().save(*args, **kwargs)


class TicketMessage(models.Model):
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='ticket_messages')
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ticket_messages'
        ordering = ['created_at', 'id']


class TicketAttachment(models.Model):
    class AttachmentType(models.TextChoices):
        IMAGE = 'image', 'Image'
        PDF = 'pdf', 'PDF'
        AUDIO = 'audio', 'Audio'
        DOCUMENT = 'document', 'Document'

    message = models.ForeignKey(TicketMessage, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='tickets/attachments/')
    original_name = models.CharField(max_length=255, blank=True, default='')
    attachment_type = models.CharField(max_length=20, choices=AttachmentType.choices)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ticket_attachments'
        ordering = ['id']
