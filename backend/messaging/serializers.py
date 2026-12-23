from rest_framework import serializers

from messaging.models import Message, MessageAttachment, MessageRecipient


class MessageAttachmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = MessageAttachment
        fields = ['id', 'file', 'filename', 'created_at']


class MessageListSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)
    sender_role = serializers.CharField(source='sender.role', read_only=True)
    sender_photo = serializers.SerializerMethodField()
    attachments = MessageAttachmentSerializer(many=True, read_only=True)
    read_count = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            'id', 'sender_name', 'sender_role', 'sender_photo',
            'subject', 'body', 'message_type',
            'recipient_group', 'recipient_count', 'read_count',
            'attachments', 'created_at',
        ]

    def get_read_count(self, obj):
        return obj.recipients.filter(is_read=True).count()

    def get_sender_photo(self, obj):
        request = self.context.get('request')
        if obj.sender.profile_photo and request:
            return request.build_absolute_uri(obj.sender.profile_photo.url)
        return None


class InboxMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)
    sender_role = serializers.CharField(source='sender.role', read_only=True)
    sender_photo = serializers.SerializerMethodField()
    attachments = MessageAttachmentSerializer(many=True, read_only=True)
    is_read = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            'id', 'sender_name', 'sender_role', 'sender_photo',
            'subject', 'body', 'message_type',
            'attachments', 'is_read', 'created_at',
        ]

    def get_sender_photo(self, obj):
        request = self.context.get('request')
        if obj.sender.profile_photo and request:
            return request.build_absolute_uri(obj.sender.profile_photo.url)
        return None

    def get_is_read(self, obj):
        user = self.context.get('request').user
        try:
            return obj.recipients.get(recipient=user).is_read
        except Exception:
            return False
