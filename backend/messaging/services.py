import mimetypes

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count

from core.exceptions import DomainError
from core.images import compress_image
from items.models import Item
from notifications.services import mark_chat_as_read, notify_new_message

from .models import Chat, Message

User = get_user_model()


def group_name(chat_id):
    return f'chat_{chat_id}'


def _broadcast(chat_id, event):
    async_to_sync(get_channel_layer().group_send)(group_name(chat_id), event)


def _get_or_create_chat(user, other, item):
    # Lock both users in a fixed order, so two parallel requests do not create two chats.
    list(User.objects.select_for_update().filter(pk__in=[user.pk, other.pk]).order_by('pk'))
    chat = (
        Chat.objects.annotate(size=Count('participants'))
        .filter(size=2, item=item, participants=user)
        .filter(participants=other)
        .first()
    )
    if chat:
        return chat, False
    chat = Chat.objects.create(item=item)
    chat.participants.set([user, other])
    return chat, True


def _has_contact(item, visitor):
    return (
        item.booking_requests.filter(requester=visitor).exists()
        or Chat.objects.filter(item=item, participants=visitor).exists()
    )


@transaction.atomic
def open_item_chat(user, recipient_id, item_id):
    """Chat between a listing owner and a visitor. Returns (chat, created)."""
    item = Item.objects.filter(pk=item_id).first()
    if item is None:
        raise DomainError('Item not found.', 'item_not_found')
    recipient = User.objects.filter(pk=recipient_id, is_active=True).first()
    if recipient is None:
        raise DomainError('User not found.', 'user_not_found')
    if user.pk == recipient.pk:
        raise DomainError("You can't start a chat with yourself.", 'self_chat_creation')
    if item.owner_id not in (user.pk, recipient.pk):
        raise DomainError('You can only start a chat with the owner of the item.', 'recipient_not_owner')
    is_owner = item.owner_id == user.pk
    # Without this check the owner of any listing could write to any user, and visitors would see hidden listings.
    if not _has_contact(item, recipient if is_owner else user):
        if is_owner:
            raise DomainError("This person hasn't contacted you about the item.", 'no_contact')
        if not Item.objects.public().filter(pk=item.pk).exists():
            raise DomainError('Item not found.', 'item_not_found')
    return _get_or_create_chat(user, recipient, item)


@transaction.atomic
def open_support_chat(user):
    support = User.objects.filter(pk=settings.SUPPORT_USER_ID, is_staff=True, is_active=True).first()
    if support is None:
        raise DomainError("The support chat isn't set up.", 'support_unavailable', status_code=503)
    if user.pk == support.pk:
        raise DomainError("You can't start a chat with yourself.", 'self_chat_creation')
    return _get_or_create_chat(user, support, None)


@transaction.atomic
def send_message(chat, sender, content='', attachment=None, temp_id=None):
    content = content.strip()
    if not content and not attachment:
        raise DomainError('The message is empty.', 'empty_message')
    # The sender may have been blocked after opening the WebSocket.
    if not User.objects.filter(pk=sender.pk, is_active=True).exists():
        raise DomainError('Your account is blocked.', 'account_blocked')
    recipient = chat.participants.exclude(pk=sender.pk).first()
    if recipient is None or not recipient.is_active:
        raise DomainError('This person has deleted their account.', 'recipient_unavailable')

    if temp_id:
        # The client did not get an answer and sent the same message again.
        Chat.objects.select_for_update().get(pk=chat.pk)
        existing = chat.messages.filter(sender=sender, temp_id=temp_id).first()
        if existing:
            return existing

    message = Message(chat=chat, sender=sender, recipient=recipient, content=content, temp_id=temp_id or None)
    if attachment:
        is_pdf = attachment.name.lower().endswith('.pdf')
        file = attachment if is_pdf else compress_image(attachment, max_side=1024, quality=75)
        message.attachment = file
        message.attachment_filename = file.name[-255:]
        message.attachment_mime_type = mimetypes.guess_type(file.name)[0] or ''
    message.save()
    Chat.objects.filter(pk=chat.pk).update(last_message_at=message.created_at)

    unread = chat.messages.filter(recipient=recipient, is_read=False).count()
    notify_new_message(message, unread)
    transaction.on_commit(lambda: _broadcast_message(message))
    return message


def _broadcast_message(message):
    from .serializers import MessageSerializer

    _broadcast(message.chat_id, {'type': 'chat.message', 'message': MessageSerializer(message).data})


def mark_messages_as_read(chat_id, reader_id, message_ids=None):
    """Mark incoming messages as read, all of them when no ids are passed."""
    messages = Message.objects.filter(chat_id=chat_id, recipient_id=reader_id, is_read=False)
    if message_ids is not None:
        messages = messages.filter(pk__in=message_ids)
    updated_ids = list(messages.values_list('pk', flat=True))
    if updated_ids:
        Message.objects.filter(pk__in=updated_ids).update(is_read=True)
        _broadcast(chat_id, {'type': 'chat.read', 'reader_id': reader_id, 'message_ids': updated_ids})
        if not Message.objects.filter(chat_id=chat_id, recipient_id=reader_id, is_read=False).exists():
            mark_chat_as_read(reader_id, chat_id)
