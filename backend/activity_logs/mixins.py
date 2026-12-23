from activity_logs.models import ActivityLog


def _get_client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')

LABELS = {
    'student': 'élève',
    'parent': 'parent',
    'class': 'classe',
    'student_document': 'document élève',
    'school_document': 'document institution',
    'teaching_assignment': 'affectation enseignant',
    'user': 'utilisateur',
    'class_change_request': 'demande de changement de classe',
}

ACTION_VERBS = {
    ActivityLog.Action.CREATE: 'a créé',
    ActivityLog.Action.UPDATE: 'a modifié',
    ActivityLog.Action.DELETE: 'a supprimé',
    ActivityLog.Action.UPLOAD: 'a uploadé',
}


def _build_detail(action, target_type, target_name):
    verb = ACTION_VERBS.get(action, action)
    label = LABELS.get(target_type, target_type)
    if target_name:
        return f'{verb} le/la {label} "{target_name}"'
    return f'{verb} un(e) {label}'


class ActivityLogMixin:
    log_target_type = ''
    log_target_name_field = 'name'

    def _get_target_name(self, instance):
        return str(getattr(instance, self.log_target_name_field, '') or '')

    def _log(self, request, action, instance=None, target_name='', target_id=None,
             school_class_id=None, metadata=None):
        user = request.user
        if not user or not user.is_authenticated:
            return
        name = target_name or (self._get_target_name(instance) if instance else '')
        tid = target_id or (instance.pk if instance else None)
        school_id = getattr(user, 'school_id', None)
        ActivityLog.objects.create(
            user=user,
            school_id=school_id,
            action=action,
            target_type=self.log_target_type,
            target_id=tid,
            target_name=name,
            detail=_build_detail(action, self.log_target_type, name),
            school_class_id=school_class_id,
            metadata=metadata or {},
            ip_address=_get_client_ip(request),
        )

    def perform_create(self, serializer):
        super().perform_create(serializer)
        self._log(self.request, ActivityLog.Action.CREATE, serializer.instance)

    def perform_update(self, serializer):
        super().perform_update(serializer)
        self._log(self.request, ActivityLog.Action.UPDATE, serializer.instance)

    def perform_destroy(self, instance):
        name = self._get_target_name(instance)
        tid = instance.pk
        super().perform_destroy(instance)
        self._log(self.request, ActivityLog.Action.DELETE, target_name=name, target_id=tid)
