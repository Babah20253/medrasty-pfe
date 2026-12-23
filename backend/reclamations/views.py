from django.core.paginator import EmptyPage, Paginator
from django.db.models import Count, Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from reclamations.models import ReclamationSettings, Ticket
from reclamations.serializers import (
    ReclamationSettingsSerializer,
    TicketCreateSerializer,
    TicketDetailSerializer,
    TicketListSerializer,
    TicketReplySerializer,
)


def _paginate(queryset, page_number, page_size):
    paginator = Paginator(queryset, page_size)
    try:
        page = paginator.page(page_number)
    except EmptyPage:
        page = paginator.page(paginator.num_pages) if paginator.num_pages else []
    return page, paginator


def _get_school(user):
    if user.school_id is None:
        raise PermissionDenied('Utilisateur non lié à un établissement.')
    from schools.models import School
    return School.objects.get(id=user.school_id)


def _require_role(user, *roles):
    if user.role not in roles:
        raise PermissionDenied('Accès refusé.')


def _reclamations_enabled(school):
    settings_obj, _ = ReclamationSettings.objects.get_or_create(school=school)
    return settings_obj.is_enabled


# ──────────────────────────────────────────────────
# PARENT
# ──────────────────────────────────────────────────

class ParentTicketViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def _get_school_and_check(self):
        user = self.request.user
        _require_role(user, User.Role.PARENT)
        school = _get_school(user)
        return school

    def list(self, request):
        school = self._get_school_and_check()
        qs = Ticket.objects.select_related('student').filter(
            parent=request.user, school=school
        ).order_by('-created_at')

        ticket_type = request.query_params.get('type')
        stat = request.query_params.get('status')
        if ticket_type:
            qs = qs.filter(ticket_type=ticket_type)
        if stat:
            qs = qs.filter(status=stat)

        page_number = int(request.query_params.get('page', 1) or 1)
        page_size = int(request.query_params.get('page_size', 20) or 20)
        page_size = min(max(page_size, 1), 100)
        page, paginator = _paginate(qs, page_number, page_size)

        serializer = TicketListSerializer(page, many=True, context={'request': request})
        return Response({
            'count': paginator.count,
            'page': page.number if paginator.count else 1,
            'page_size': page_size,
            'num_pages': paginator.num_pages,
            'results': serializer.data,
        })

    def create(self, request):
        school = self._get_school_and_check()
        if not _reclamations_enabled(school):
            return Response(
                {'detail': 'Les demandes et réclamations sont temporairement indisponibles. Veuillez contacter l\'administration.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        first_ticket = Ticket.objects.filter(parent=request.user, school=school).order_by('-id').first()
        if first_ticket and first_ticket.is_parent_blocked:
            return Response(
                {'detail': 'Votre accès aux demandes a été temporairement bloqué.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = TicketCreateSerializer(
            data=request.data,
            context={
                'request': request,
                'school': school,
                'images': request.FILES.getlist('images'),
                'pdfs': request.FILES.getlist('pdfs'),
                'audios': request.FILES.getlist('audios'),
            },
        )
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save()
        ticket = Ticket.objects.prefetch_related('messages__attachments', 'messages__sender').get(pk=ticket.pk)
        return Response(TicketDetailSerializer(ticket, context={'request': request}).data, status=status.HTTP_201_CREATED)

    def retrieve(self, request, pk=None):
        self._get_school_and_check()
        try:
            ticket = Ticket.objects.prefetch_related(
                'messages', 'messages__attachments', 'messages__sender'
            ).get(pk=pk, parent=request.user)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(TicketDetailSerializer(ticket, context={'request': request}).data)

    def destroy(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, parent=request.user, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if ticket.status != Ticket.Status.UNREAD:
            return Response(
                {'detail': 'Impossible de supprimer une demande déjà traitée.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ticket.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'], url_path='reply')
    def reply(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, parent=request.user, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        if ticket.status == Ticket.Status.CLOSED:
            return Response({'detail': 'Cette demande est fermée.'}, status=status.HTTP_400_BAD_REQUEST)
        if ticket.is_parent_blocked:
            return Response({'detail': 'Votre accès aux demandes a été temporairement bloqué.'}, status=status.HTTP_403_FORBIDDEN)
        if not ticket.chat_enabled:
            return Response({'detail': 'La discussion n\'est pas encore activée par le secrétaire.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = TicketReplySerializer(data=request.data, context={
            'request': request,
            'images': request.FILES.getlist('images'),
            'pdfs': request.FILES.getlist('pdfs'),
            'audios': request.FILES.getlist('audios'),
        })
        serializer.is_valid(raise_exception=True)
        msg = serializer.save(ticket=ticket, sender=request.user)

        from reclamations.serializers import TicketMessageSerializer
        msg = TicketMessage.objects.prefetch_related('attachments').get(pk=msg.pk)
        return Response(TicketMessageSerializer(msg, context={'request': request}).data, status=status.HTTP_201_CREATED)


# ──────────────────────────────────────────────────
# SECRETARY
# ──────────────────────────────────────────────────

class SecretaryTicketViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def _get_school_and_check(self):
        user = self.request.user
        _require_role(user, User.Role.SECRETARY, User.Role.DIRECTOR)
        school = _get_school(user)
        return school

    def list(self, request):
        school = self._get_school_and_check()
        qs = Ticket.objects.select_related(
            'parent', 'student', 'assigned_to'
        ).filter(school=school).order_by('-created_at')

        ticket_type = request.query_params.get('type')
        stat = request.query_params.get('status')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        class_id = request.query_params.get('class_id')
        department_id = request.query_params.get('department_id')
        specialty_id = request.query_params.get('specialty_id')
        cycle_id = request.query_params.get('cycle_id')
        level_id = request.query_params.get('level_id')
        school_cycle = request.query_params.get('school_cycle')

        if ticket_type:
            qs = qs.filter(ticket_type=ticket_type)
        if stat:
            qs = qs.filter(status=stat)
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        if class_id:
            qs = qs.filter(student__current_class_id=class_id)
        if department_id:
            qs = qs.filter(student__current_class__department_id=department_id)
        if specialty_id:
            qs = qs.filter(student__current_class__specialty_id=specialty_id)
        if cycle_id:
            qs = qs.filter(student__current_class__cycle_id=cycle_id)
        if level_id:
            qs = qs.filter(student__current_class__level_id=level_id)
        if school_cycle:
            qs = qs.filter(student__current_class__level__school_cycle=school_cycle)

        page_number = int(request.query_params.get('page', 1) or 1)
        page_size = int(request.query_params.get('page_size', 20) or 20)
        page_size = min(max(page_size, 1), 100)
        page, paginator = _paginate(qs, page_number, page_size)

        serializer = TicketListSerializer(page, many=True, context={'request': request})

        unread = qs.filter(status=Ticket.Status.UNREAD).count()
        in_progress = qs.filter(status=Ticket.Status.READ).count()
        resolved = qs.filter(status=Ticket.Status.RESOLVED).count()
        closed = qs.filter(status=Ticket.Status.CLOSED).count()

        return Response({
            'count': paginator.count,
            'page': page.number if paginator.count else 1,
            'page_size': page_size,
            'num_pages': paginator.num_pages,
            'stats': {
                'unread': unread,
                'in_progress': in_progress,
                'resolved': resolved,
                'closed': closed,
            },
            'results': serializer.data,
        })

    def retrieve(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.prefetch_related(
                'messages', 'messages__attachments', 'messages__sender'
            ).get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        if ticket.status == Ticket.Status.UNREAD:
            Ticket.objects.filter(pk=pk).update(status=Ticket.Status.READ)

        ticket = Ticket.objects.prefetch_related('messages__attachments', 'messages__sender').get(pk=pk)
        return Response(TicketDetailSerializer(ticket, context={'request': request}).data)

    @action(detail=True, methods=['post'], url_path='reply')
    def reply(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        if ticket.status == Ticket.Status.CLOSED:
            return Response({'detail': 'Cette demande est fermée.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = TicketReplySerializer(data=request.data, context={
            'request': request,
            'images': request.FILES.getlist('images'),
            'pdfs': request.FILES.getlist('pdfs'),
            'audios': request.FILES.getlist('audios'),
        })
        serializer.is_valid(raise_exception=True)
        msg = serializer.save(ticket=ticket, sender=request.user)

        from reclamations.models import TicketMessage
        from reclamations.serializers import TicketMessageSerializer
        msg = TicketMessage.objects.prefetch_related('attachments').get(pk=msg.pk)
        return Response(TicketMessageSerializer(msg, context={'request': request}).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        ticket.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'], url_path='resolve')
    def resolve(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if ticket.status == Ticket.Status.CLOSED:
            return Response({'detail': 'Cette demande est déjà fermée.'}, status=status.HTTP_400_BAD_REQUEST)
        ticket.status = Ticket.Status.RESOLVED
        ticket.save(update_fields=['status', 'updated_at'])
        return Response({'detail': 'Demande marquée comme résolue.'})

    @action(detail=True, methods=['post'], url_path='close')
    def close(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        ticket.status = Ticket.Status.CLOSED
        ticket.save(update_fields=['status', 'updated_at'])
        return Response({'detail': 'Demande fermée.'})

    @action(detail=True, methods=['post'], url_path='assign')
    def assign(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        user_id = request.data.get('user_id')
        if not user_id:
            return Response({'detail': 'user_id requis.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            assignee = User.objects.get(pk=user_id, school_id=school.id)
        except User.DoesNotExist:
            return Response({'detail': 'Utilisateur introuvable dans cet établissement.'}, status=status.HTTP_404_NOT_FOUND)

        ticket.assigned_to = assignee
        ticket.save(update_fields=['assigned_to', 'updated_at'])
        return Response({'detail': 'Demande assignée.', 'assigned_to': assignee.full_name})

    @action(detail=True, methods=['post'], url_path='enable-chat')
    def enable_chat(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        ticket.chat_enabled = True
        ticket.chat_enabled_by = request.user
        ticket.save(update_fields=['chat_enabled', 'chat_enabled_by', 'updated_at'])
        return Response({'detail': 'Discussion activée.'})

    @action(detail=True, methods=['post'], url_path='disable-chat')
    def disable_chat(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        ticket.chat_enabled = False
        ticket.save(update_fields=['chat_enabled', 'updated_at'])
        return Response({'detail': 'Discussion désactivée.'})

    @action(detail=True, methods=['post'], url_path='block-parent')
    def block_parent(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        Ticket.objects.filter(parent=ticket.parent, school=school).update(is_parent_blocked=True)
        return Response({'detail': 'Parent bloqué temporairement.'})

    @action(detail=True, methods=['post'], url_path='unblock-parent')
    def unblock_parent(self, request, pk=None):
        school = self._get_school_and_check()
        try:
            ticket = Ticket.objects.get(pk=pk, school=school)
        except Ticket.DoesNotExist:
            return Response({'detail': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        Ticket.objects.filter(parent=ticket.parent, school=school).update(is_parent_blocked=False)
        return Response({'detail': 'Parent débloqué.'})


# ──────────────────────────────────────────────────
# SETTINGS
# ──────────────────────────────────────────────────

class ReclamationSettingsViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def _get_school_and_check(self):
        user = self.request.user
        _require_role(user, User.Role.SECRETARY, User.Role.DIRECTOR)
        return _get_school(user)

    def list(self, request):
        school = self._get_school_and_check()
        obj, _ = ReclamationSettings.objects.get_or_create(school=school)
        return Response(ReclamationSettingsSerializer(obj).data)

    def create(self, request):
        school = self._get_school_and_check()
        obj, _ = ReclamationSettings.objects.get_or_create(school=school)
        serializer = ReclamationSettingsSerializer(obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
