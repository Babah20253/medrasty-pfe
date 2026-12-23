from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from activity_logs.models import ActivityLog
from activity_logs.serializers import ActivityLogSerializer


class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        params = self.request.query_params

        qs = ActivityLog.objects.select_related(
            'user', 'school', 'school_class'
        ).all()

        if user.role == User.Role.SUPERADMIN:
            pass
        elif user.role == User.Role.DIRECTOR:
            qs = qs.filter(
                school_id=user.school_id,
                user__role__in=[User.Role.TEACHER, User.Role.SUPERVISOR],
            )
        elif user.role == User.Role.SECRETARY:
            qs = qs.filter(
                school_id=user.school_id,
                user__role__in=[User.Role.TEACHER, User.Role.SUPERVISOR],
            )
            # Appliquer le périmètre du secrétaire
            try:
                sp = user.secretary_profile
                if not sp.is_general:
                    scope_filter = sp.get_class_scope_filter()
                    if scope_filter:
                        from academics.models import SchoolClass
                        class_ids = list(
                            SchoolClass.objects.filter(
                                school_id=user.school_id, **scope_filter
                            ).values_list('id', flat=True)
                        )
                        qs = qs.filter(school_class_id__in=class_ids)
            except Exception:
                pass
        else:
            return ActivityLog.objects.none()

        # ── Filtres ────────────────────────────────────────────────────────
        user_id    = params.get('user_id')
        search     = params.get('search', '').strip()
        action     = params.get('action')
        target_type = params.get('target_type')
        class_id   = params.get('class_id')
        school_id  = params.get('school_id')
        date       = params.get('date')
        date_from  = params.get('date_from')
        date_to    = params.get('date_to')
        hour       = params.get('hour')

        if user_id:
            qs = qs.filter(user_id=user_id)
        if search:
            qs = qs.filter(user__full_name__icontains=search)
        if action:
            qs = qs.filter(action=action)
        if target_type:
            qs = qs.filter(target_type=target_type)
        if class_id:
            qs = qs.filter(school_class_id=class_id)
        if school_id and user.role == User.Role.SUPERADMIN:
            qs = qs.filter(school_id=school_id)
        if date:
            qs = qs.filter(created_at__date=date)
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        if hour:
            qs = qs.filter(created_at__hour=int(hour))

        return qs

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        page_number = int(request.query_params.get('page', 1) or 1)
        page_size = int(request.query_params.get('page_size', 20) or 20)
        page_size = min(max(page_size, 1), 100)
        from django.core.paginator import Paginator, EmptyPage
        paginator = Paginator(queryset, page_size)
        try:
            page = paginator.page(page_number)
        except EmptyPage:
            page = []
        serializer = self.get_serializer(page, many=True)
        return Response({
            'count': paginator.count,
            'page': page_number,
            'page_size': page_size,
            'results': serializer.data,
        })
