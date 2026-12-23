from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User, TeacherProfile, SupervisorProfile, ParentProfile
from messaging.models import Message, MessageAttachment, MessageRecipient
from messaging.serializers import InboxMessageSerializer, MessageListSerializer

# Groupes valides
VALID_GROUPS = ('parents', 'teachers', 'supervisors', 'individual')


def _apply_secretary_scope(user, role_filter):
    """Applique le périmètre du secrétaire spécialisé sur un queryset User."""
    if user.role != User.Role.SECRETARY:
        return role_filter
    try:
        sp = user.secretary_profile
        if sp.is_general:
            return role_filter
        if sp.study_cycle_id:
            if 'teacher' in role_filter.get('role', ''):
                return {**role_filter,
                        'teacher_profile__teaching_assignments__school_class__cycle_id': sp.study_cycle_id}
            if 'parent' in role_filter.get('role', ''):
                return {**role_filter,
                        'parent_profile__students__current_class__cycle_id': sp.study_cycle_id}
    except Exception:
        pass
    return role_filter


def _get_users_by_group(school_id, group, sp=None, cycle_id=None, level_id=None,
                         class_id=None, department_id=None, specialty_id=None, search=None):
    """Retourne les User destinataires selon le groupe et les filtres."""

    if group == 'parents':
        qs = User.objects.filter(
            role=User.Role.PARENT,
            parent_profile__school_id=school_id,
            is_active=True,
        )
        if sp and not sp.is_general:
            if sp.study_cycle_id:
                qs = qs.filter(parent_profile__students__current_class__cycle_id=sp.study_cycle_id)
            elif sp.school_cycle:
                qs = qs.filter(parent_profile__students__current_class__level__school_cycle=sp.school_cycle)
            elif sp.department_id:
                qs = qs.filter(parent_profile__students__current_class__department_id=sp.department_id)
            elif sp.specialty_id:
                qs = qs.filter(parent_profile__students__specialty_id=sp.specialty_id)
        if cycle_id:
            qs = qs.filter(parent_profile__students__current_class__cycle_id=cycle_id)
        if level_id:
            qs = qs.filter(parent_profile__students__current_class__level_id=level_id)
        if class_id:
            qs = qs.filter(parent_profile__students__current_class_id=class_id)
        if department_id:
            qs = qs.filter(parent_profile__students__current_class__department_id=department_id)
        if specialty_id:
            qs = qs.filter(parent_profile__students__specialty_id=specialty_id)

    elif group == 'teachers':
        qs = User.objects.filter(
            role=User.Role.TEACHER,
            teacher_profile__school_id=school_id,
            is_active=True,
        )
        if sp and not sp.is_general:
            if sp.study_cycle_id:
                qs = qs.filter(teacher_profile__teaching_assignments__school_class__cycle_id=sp.study_cycle_id)
            elif sp.school_cycle:
                qs = qs.filter(teacher_profile__teaching_assignments__school_class__level__school_cycle=sp.school_cycle)
            elif sp.department_id:
                qs = qs.filter(teacher_profile__teaching_assignments__school_class__department_id=sp.department_id)
            elif sp.specialty_id:
                qs = qs.filter(teacher_profile__teaching_assignments__school_class__specialty_id=sp.specialty_id)
        if cycle_id:
            qs = qs.filter(teacher_profile__teaching_assignments__school_class__cycle_id=cycle_id)
        if level_id:
            qs = qs.filter(teacher_profile__teaching_assignments__school_class__level_id=level_id)
        if class_id:
            qs = qs.filter(teacher_profile__teaching_assignments__school_class_id=class_id)
        if department_id:
            qs = qs.filter(teacher_profile__teaching_assignments__school_class__department_id=department_id)
        if specialty_id:
            qs = qs.filter(teacher_profile__teaching_assignments__school_class__specialty_id=specialty_id)

    elif group == 'supervisors':
        qs = User.objects.filter(
            role=User.Role.SUPERVISOR,
            supervisor_profile__school_id=school_id,
            is_active=True,
        )

    else:
        return User.objects.none()

    if search:
        qs = qs.filter(
            Q(full_name__icontains=search) |
            Q(phone__icontains=search)
        )

    return qs.distinct()


# ─── Secretary: send & view sent ─────────────────────────────────────────────

class SecretaryMessageViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def _check_secretary(self):
        user = self.request.user
        if user.role not in (User.Role.SECRETARY, User.Role.DIRECTOR):
            raise PermissionDenied('Accès réservé au secrétaire ou directeur.')
        if not user.school_id:
            raise PermissionDenied('Utilisateur non lié à une école.')
        return user

    def _get_sp(self, user):
        if user.role == User.Role.SECRETARY:
            try:
                return user.secretary_profile
            except Exception:
                pass
        return None

    # ── Liste des messages envoyés ────────────────────────────────────────────
    def list(self, request):
        user = self._check_secretary()
        qs = Message.objects.filter(sender=user).prefetch_related('attachments', 'recipients')
        msg_type = request.query_params.get('type')
        group = request.query_params.get('group')
        if msg_type:
            qs = qs.filter(message_type=msg_type)
        if group:
            qs = qs.filter(recipient_group=group)
        return Response(MessageListSerializer(qs, many=True, context={'request': request}).data)

    # ── Recherche de destinataires (champ de recherche) ───────────────────────
    @action(detail=False, methods=['get'], url_path='search-recipients')
    def search_recipients(self, request):
        """
        Recherche des destinataires par nom.
        ?group=parents|teachers|supervisors  (obligatoire)
        ?q=ahmed                              (recherche par nom)
        ?cycle_id=6&class_id=5               (filtres optionnels)
        """
        user = self._check_secretary()
        sp = self._get_sp(user)

        group = request.query_params.get('group')
        if group not in VALID_GROUPS or group == 'individual':
            return Response(
                {'detail': 'group doit être "parents", "teachers" ou "supervisors".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        search = request.query_params.get('q', '').strip()
        cycle_id = request.query_params.get('cycle_id') or None
        level_id = request.query_params.get('level_id') or None
        class_id = request.query_params.get('class_id') or None
        department_id = request.query_params.get('department_id') or None
        specialty_id = request.query_params.get('specialty_id') or None

        # Minimum 2 caractères requis
        if len(search) < 2:
            return Response({'count': 0, 'results': [], 'min_chars': 2})

        qs = _get_users_by_group(
            school_id=user.school_id,
            group=group, sp=sp,
            cycle_id=cycle_id, level_id=level_id, class_id=class_id,
            department_id=department_id, specialty_id=specialty_id,
            search=search,
        )

        return Response({
            'count': qs.count(),
            'results': [
                {
                    'id': u.id,
                    'full_name': u.full_name,
                    'role': u.role,
                    'photo': request.build_absolute_uri(u.profile_photo.url) if u.profile_photo else None,
                }
                for u in qs[:50]
            ],
        })

    # ── Envoyer un message ────────────────────────────────────────────────────
    @transaction.atomic
    def create(self, request):
        """
        Deux modes d'envoi :
        1. Par groupe   : recipient_group = parents | teachers | supervisors
        2. Individuel   : recipient_group = individual + recipient_ids = [1, 2, 3]
        """
        user = self._check_secretary()
        sp = self._get_sp(user)
        from schools.models import School
        school = School.objects.get(id=user.school_id)

        group = request.data.get('recipient_group')
        if group not in VALID_GROUPS:
            return Response(
                {'detail': f'recipient_group doit être : {", ".join(VALID_GROUPS)}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = request.data.get('subject', '')
        body = request.data.get('body', '')
        msg_type = request.data.get('message_type', Message.MessageType.NORMAL)

        if not body and not request.FILES:
            return Response(
                {'detail': 'Le message doit contenir un texte ou une pièce jointe.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ── Mode individuel ──────────────────────────────────────────────────
        if group == 'individual':
            ids = request.data.get('recipient_ids', [])
            if isinstance(ids, str):
                ids = [int(i) for i in ids.split(',') if i.strip().isdigit()]
            if not ids:
                return Response(
                    {'detail': 'recipient_ids est requis pour le mode individuel.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            recipients = list(User.objects.filter(
                id__in=ids,
                school_id=user.school_id,
                is_active=True,
            ))
            if not recipients:
                return Response(
                    {'detail': 'Aucun destinataire valide trouvé.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # ── Mode groupe ──────────────────────────────────────────────────────
        else:
            cycle_id = request.data.get('cycle_id') or None
            class_id = request.data.get('class_id') or None
            department_id = request.data.get('department_id') or None
            specialty_id = request.data.get('specialty_id') or None

            qs = _get_users_by_group(
                school_id=user.school_id,
                group=group, sp=sp,
                cycle_id=cycle_id, class_id=class_id,
                department_id=department_id, specialty_id=specialty_id,
            )
            recipients = list(qs)
            if not recipients:
                return Response(
                    {'detail': 'Aucun destinataire trouvé avec ces filtres.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        message = Message.objects.create(
            sender=user,
            school=school,
            subject=subject,
            body=body,
            message_type=msg_type,
            recipient_group=group,
            cycle_id=request.data.get('cycle_id') or None,
            class_id=request.data.get('class_id') or None,
            department_id=request.data.get('department_id') or None,
            specialty_id=request.data.get('specialty_id') or None,
            recipient_count=len(recipients),
        )

        for f in request.FILES.getlist('attachments'):
            MessageAttachment.objects.create(message=message, file=f, filename=f.name)

        MessageRecipient.objects.bulk_create([
            MessageRecipient(message=message, recipient=u)
            for u in recipients
        ])

        return Response({
            'detail': f'Message envoyé à {len(recipients)} destinataire(s).',
            'message_id': message.id,
            'recipient_count': len(recipients),
        }, status=status.HTTP_201_CREATED)


# ─── Inbox ────────────────────────────────────────────────────────────────────

class InboxViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        user = request.user
        qs = Message.objects.filter(
            recipients__recipient=user
        ).prefetch_related('attachments', 'recipients').order_by('-created_at')

        msg_type = request.query_params.get('type')
        is_read = request.query_params.get('is_read')
        sender_role = request.query_params.get('sender_role')
        if msg_type:
            qs = qs.filter(message_type=msg_type)
        if is_read is not None:
            qs = qs.filter(recipients__recipient=user, recipients__is_read=is_read.lower() == 'true')
        if sender_role:
            qs = qs.filter(sender__role=sender_role)

        unread_count = MessageRecipient.objects.filter(recipient=user, is_read=False).count()

        return Response({
            'unread_count': unread_count,
            'results': InboxMessageSerializer(qs, many=True, context={'request': request}).data,
        })

    def retrieve(self, request, pk=None):
        user = request.user
        try:
            mr = MessageRecipient.objects.get(message_id=pk, recipient=user)
        except MessageRecipient.DoesNotExist:
            return Response({'detail': 'Message introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        if not mr.is_read:
            mr.is_read = True
            mr.read_at = timezone.now()
            mr.save(update_fields=['is_read', 'read_at'])

        msg = Message.objects.prefetch_related('attachments').get(pk=pk)
        return Response(InboxMessageSerializer(msg, context={'request': request}).data)
