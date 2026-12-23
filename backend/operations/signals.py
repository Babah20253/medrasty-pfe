from django.db.models.signals import post_save
from django.dispatch import receiver

from notifications.models import EventNotification
from operations.models import Absence, Grade, Incident


def _create_parent_notification(*, student, category, title, message, metadata=None, teacher_name=''):
    parent_user = getattr(student.parent, 'user', None)
    if parent_user is None:
        return
    EventNotification.objects.create(
        recipient=parent_user,
        student=student,
        category=category,
        title=title,
        message=message,
        metadata=metadata or {},
        teacher_name=teacher_name,
    )


@receiver(post_save, sender=Grade)
def notify_grade_created(sender, instance, created, **kwargs):
    if not created or kwargs.get('raw'):  # raw : import loaddata
        return
    student = instance.student
    teacher_name = ''
    if instance.entered_by_id:
        try:
            teacher_name = instance.entered_by.user.full_name
        except Exception:
            pass
    subject_name = instance.subject.name if instance.subject_id else ''
    _create_parent_notification(
        student=student,
        category=EventNotification.Category.GRADE,
        title='Nouvelle note publiee',
        message=f"Une nouvelle note a ete publiee pour {student.full_name} en {subject_name}.",
        metadata={
            'grade_id': instance.id,
            'subject_id': instance.subject_id,
            'academic_year_id': instance.academic_year_id,
            'period_id': instance.period_id,
        },
        teacher_name=teacher_name,
    )


@receiver(post_save, sender=Absence)
def notify_absence_created(sender, instance, created, **kwargs):
    if not created or kwargs.get('raw'):  # raw : import loaddata
        return
    student = instance.student
    _create_parent_notification(
        student=student,
        category=EventNotification.Category.ABSENCE,
        title='Nouvelle absence enregistree',
        message=f"Une absence a ete enregistree pour {student.full_name} le {instance.date}.",
        metadata={
            'absence_id': instance.id,
            'date': str(instance.date),
            'is_justified': instance.is_justified,
        },
    )


@receiver(post_save, sender=Incident)
def notify_incident_created(sender, instance, created, **kwargs):
    if not created or kwargs.get('raw'):  # raw : import loaddata
        return
    student = instance.student
    _create_parent_notification(
        student=student,
        category=EventNotification.Category.INCIDENT,
        title='Nouvel incident enregistre',
        message=f"Un incident a ete enregistre pour {student.full_name}: {instance.title}.",
        metadata={
            'incident_id': instance.id,
            'severity': instance.severity,
            'date': str(instance.date),
        },
    )
