from rest_framework import serializers

from core.validators import validate_chat_attachment
from items.serializers import ItemSerializer
from users.serializers import UserSummarySerializer

from .attachments import get_attachment_url
from .models import MAX_MESSAGE_LENGTH, Chat, Message


class MessageSerializer(serializers.ModelSerializer):
    sender_details = UserSummarySerializer(source='sender')
    attachment_url = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            'id', 'chat', 'sender', 'recipient', 'content', 'created_at', 'is_read', 'sender_details',
            'attachment_url', 'attachment_filename', 'attachment_mime_type', 'temp_id',
        ]
        read_only_fields = fields

    def get_attachment_url(self, message):
        return get_attachment_url(message)


class MessageCreateSerializer(serializers.Serializer):
    content = serializers.CharField(required=False, allow_blank=True, default='', max_length=MAX_MESSAGE_LENGTH)
    attachment = serializers.FileField(required=False, validators=[validate_chat_attachment])
    temp_id = serializers.CharField(required=False, max_length=36)


class ChatParticipantSerializer(UserSummarySerializer):
    class Meta(UserSummarySerializer.Meta):
        fields = [*UserSummarySerializer.Meta.fields, 'last_seen']


class ChatCreateSerializer(serializers.Serializer):
    item = serializers.IntegerField()
    recipient = serializers.IntegerField()


class ChatSerializer(serializers.ModelSerializer):
    item_details = ItemSerializer(source='item')
    other_participant = serializers.SerializerMethodField()
    last_message_details = serializers.SerializerMethodField()

    class Meta:
        model = Chat
        fields = ['id', 'item_details', 'created_at', 'last_message_at', 'other_participant', 'last_message_details']
        read_only_fields = fields

    def get_other_participant(self, chat):
        me = self.context['request'].user.pk
        other = next((user for user in chat.participants.all() if user.pk != me), None)
        return ChatParticipantSerializer(other, context=self.context).data if other else None

    def get_last_message_details(self, chat):
        # `last_messages` is prefetched in the views and holds one message at most.
        if not chat.last_messages:
            return None
        message = chat.last_messages[0]
        return {
            'id': message.pk,
            'content': message.preview,
            'created_at': message.created_at.isoformat(),
            'sender_id': message.sender_id,
            'is_unread': message.recipient_id == self.context['request'].user.pk and not message.is_read,
        }
