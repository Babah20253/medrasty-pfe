from rest_framework import serializers

from activity_logs.models import ActivityLog


class ActivityLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True, default='')
    user_phone = serializers.CharField(source='user.phone', read_only=True, default='')
    user_role = serializers.CharField(source='user.role', read_only=True, default='')
    school_name = serializers.CharField(source='school.name', read_only=True, default='')
    action_display = serializers.CharField(source='get_action_display', read_only=True)

    class_name = serializers.CharField(source='school_class.name', read_only=True, default=None, allow_null=True)

    class Meta:
        model = ActivityLog
        fields = [
            'id',
            'user',
            'user_name',
            'user_phone',
            'user_role',
            'school',
            'school_name',
            'action',
            'action_display',
            'target_type',
            'target_id',
            'target_name',
            'detail',
            'school_class',
            'class_name',
            'metadata',
            'ip_address',
            'created_at',
        ]
        read_only_fields = fields
