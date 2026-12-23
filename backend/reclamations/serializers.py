from rest_framework import serializers

from academics.models import Student
from reclamations.models import ReclamationSettings, Ticket, TicketAttachment, TicketMessage


class TicketAttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = TicketAttachment
        fields = ['id', 'attachment_type', 'original_name', 'url', 'created_at']

    def get_url(self, obj):
        request = self.context.get('request')
        if not obj.file:
            return None
        if request:
            return request.build_absolute_uri(obj.file.url)
        return obj.file.url


class TicketMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)
    sender_role = serializers.CharField(source='sender.role', read_only=True)
    attachments = TicketAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = TicketMessage
        fields = ['id', 'sender', 'sender_name', 'sender_role', 'body', 'attachments', 'created_at']
        read_only_fields = fields


class TicketListSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source='parent.full_name', read_only=True)
    parent_phone = serializers.CharField(source='parent.phone', read_only=True)
    student_name = serializers.SerializerMethodField()
    chat_enabled_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = [
            'id', 'reference', 'subject', 'ticket_type', 'status',
            'parent_name', 'parent_phone', 'student_name',
            'is_parent_blocked', 'chat_enabled', 'chat_enabled_by_name',
            'created_at',
        ]

    def get_student_name(self, obj):
        return obj.student.full_name if obj.student else None

    def get_chat_enabled_by_name(self, obj):
        return obj.chat_enabled_by.full_name if obj.chat_enabled_by else None


class TicketDetailSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source='parent.full_name', read_only=True)
    parent_phone = serializers.CharField(source='parent.phone', read_only=True)
    student_name = serializers.SerializerMethodField()
    assigned_to_name = serializers.SerializerMethodField()
    chat_enabled_by_name = serializers.SerializerMethodField()
    messages = TicketMessageSerializer(many=True, read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'reference', 'subject', 'ticket_type', 'status',
            'parent', 'parent_name', 'parent_phone',
            'student_name', 'assigned_to', 'assigned_to_name',
            'is_parent_blocked', 'chat_enabled', 'chat_enabled_by_name',
            'messages', 'created_at', 'updated_at',
        ]
        read_only_fields = fields

    def get_student_name(self, obj):
        return obj.student.full_name if obj.student else None

    def get_assigned_to_name(self, obj):
        return obj.assigned_to.full_name if obj.assigned_to else None

    def get_chat_enabled_by_name(self, obj):
        return obj.chat_enabled_by.full_name if obj.chat_enabled_by else None


def _build_attachments(msg, images, pdfs, audios):
    attachments = []
    for f in images:
        attachments.append(TicketAttachment(
            message=msg, file=f,
            original_name=getattr(f, 'name', ''),
            attachment_type=TicketAttachment.AttachmentType.IMAGE,
        ))
    for f in pdfs:
        attachments.append(TicketAttachment(
            message=msg, file=f,
            original_name=getattr(f, 'name', ''),
            attachment_type=TicketAttachment.AttachmentType.PDF,
        ))
    for f in audios:
        attachments.append(TicketAttachment(
            message=msg, file=f,
            original_name=getattr(f, 'name', ''),
            attachment_type=TicketAttachment.AttachmentType.AUDIO,
        ))
    if attachments:
        TicketAttachment.objects.bulk_create(attachments)


class TicketCreateSerializer(serializers.ModelSerializer):
    body = serializers.CharField(write_only=True)
    student_id = serializers.PrimaryKeyRelatedField(
        queryset=Student.objects.all(),
        required=False, allow_null=True,
        source='student',
    )

    class Meta:
        model = Ticket
        fields = ['ticket_type', 'subject', 'student_id', 'body']

    def create(self, validated_data):
        message_body = validated_data.pop('body')

        school = self.context['school']
        parent = self.context['request'].user
        images = self.context.get('images', [])
        pdfs = self.context.get('pdfs', [])
        audios = self.context.get('audios', [])

        ticket = Ticket.objects.create(school=school, parent=parent, **validated_data)
        msg = TicketMessage.objects.create(ticket=ticket, sender=parent, body=message_body)
        _build_attachments(msg, images, pdfs, audios)

        return ticket


class TicketReplySerializer(serializers.Serializer):
    body = serializers.CharField()

    def save(self, ticket, sender):
        images = self.context.get('images', [])
        pdfs = self.context.get('pdfs', [])
        audios = self.context.get('audios', [])

        msg = TicketMessage.objects.create(ticket=ticket, sender=sender, body=self.validated_data['body'])
        _build_attachments(msg, images, pdfs, audios)

        return msg


class ReclamationSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReclamationSettings
        fields = ['is_enabled', 'updated_at']
        read_only_fields = ['updated_at']
