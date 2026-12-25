"""In-app notifications. Every notification is saved, pushed to open tabs and sent as a web push."""
import logging
import threading

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.conf import settings
from django.db import close_old_connections, transaction
from django.utils.formats import date_format

from core.text import count
from webpush.services import send_push

from .models import Notification
from .serializers import NotificationSerializer

logger = logging.getLogger(__name__)

Type = Notification.Type


def group_name(user_id):
    return f'notifications_{user_id}'


def unread_count(user_id):
    return Notification.objects.filter(recipient_id=user_id, is_read=False).count()


def create_notification(recipient, notification_type, title, message, *, sender=None, related=None, **data):
    """`related` is a (type, id) pair of the object in question, `data` goes to the client as is."""
    if not recipient.is_active:
        return None
    related_type, related_id = related or (None, None)
    notification = Notification.objects.create(
        recipient=recipient,
        sender=sender,
        notification_type=notification_type,
        title=title[:255],
        message=message,
        related_object_type=related_type,
        related_object_id=related_id,
        data=data,
    )
    transaction.on_commit(lambda: _deliver(notification))
    return notification


def _deliver(notification):
    _send_to_websocket(notification.recipient_id, {
        'type': 'notification.new',
        'notification': NotificationSerializer(notification).data,
    })
    payload = {
        'title': notification.title,
        'body': notification.message,
        'url': notification.data.get('url', '/'),
        'icon': '/icons/icon-192x192.png',
    }
    # Push services are slow, the request that caused the notification should not wait for them.
    # The thread is not a daemon, otherwise management commands would exit before it finishes.
    threading.Thread(target=_send_push, args=(notification.recipient_id, payload)).start()


def _send_to_websocket(user_id, event):
    try:
        async_to_sync(get_channel_layer().group_send)(group_name(user_id), event)
    except Exception:  # Redis may be down, the notification is already saved anyway
        logger.exception("Couldn't deliver a notification to user %s", user_id)


def _send_push(user_id, payload):
    try:
        send_push(user_id, payload)
    finally:
        close_old_connections()


def mark_as_read(user_id, notification_ids=None):
    """Mark the given notifications as read, or all of them when no ids are passed."""
    queryset = Notification.objects.filter(recipient_id=user_id, is_read=False)
    if notification_ids is not None:
        queryset = queryset.filter(pk__in=notification_ids)
    return _mark_as_read(user_id, queryset)


def _mark_as_read(user_id, notifications):
    updated = notifications.update(is_read=True)
    if updated:
        _send_to_websocket(user_id, {'type': 'notification.unread_count'})
    return updated


# --- Chat ---

def mark_chat_as_read(user_id, chat_id):
    """The user has seen the messages in the chat, so the notification about them is not needed any more."""
    return _mark_as_read(user_id, Notification.objects.filter(
        recipient_id=user_id, notification_type=Type.MESSAGE, related_object_id=chat_id, is_read=False,
    ))


def notify_new_message(message, unread_messages):
    """Keep a single notification per chat: the previous one is replaced."""
    recipient, sender, chat = message.recipient, message.sender, message.chat
    Notification.objects.filter(
        recipient=recipient, notification_type=Type.MESSAGE, related_object_id=chat.pk,
    ).delete()

    if unread_messages > 1:
        title = f'{count(unread_messages, "new message")} from {sender.display_name}'
    else:
        title = f'New message from {sender.display_name}'

    # A chat without an item is a support chat. Support staff read it together with their other chats.
    is_support_chat = chat.item_id is None and recipient.pk != settings.SUPPORT_USER_ID
    return create_notification(
        recipient, Type.MESSAGE, title, message.preview, sender=sender, related=('chat', chat.pk),
        url='/support' if is_support_chat else f'/messages/{chat.pk}',
        chat_id=chat.pk,
        message_id=message.pk,
        item_id=chat.item_id,
        item_name=chat.item.name if chat.item else None,
        sender_name=sender.display_name,
    )


# --- Bookings ---

def _booking_data(booking, **extra):
    return {
        'url': f'/profile/history?booking_id={booking.pk}',
        'booking_id': booking.pk,
        'item_id': booking.item_id,
        'item_name': booking.item.name,
        'status': booking.status,
        **extra,
    }


def _booking_period(booking):
    start, end = (date_format(day, 'M j') for day in (booking.start_date, booking.end_date))
    return f'{start} to {end}'


def notify_booking(booking, notification_type, actor, reason=''):
    """Tell the other side of the deal what `actor` has just done."""
    item, period, name = booking.item.name, _booking_period(booking), actor.display_name
    title, message = {
        Type.BOOKING_REQUEST: (
            f'New request: {item}',
            f'{name} wants to rent it from {period}.',
        ),
        Type.BOOKING_APPROVED: (
            f'Booking approved: {item}',
            f'{name} approved your request for {period}. You can download the rental agreement now.',
        ),
        Type.BOOKING_REJECTED: (
            f'Request declined: {item}',
            f'{name} declined your request for {period}.',
        ),
        Type.BOOKING_CANCELLED: (
            f'Booking canceled: {item}',
            f'{name} canceled the booking for {period}.',
        ),
        Type.BOOKING_COMPLETED: (
            f'Rental completed: {item}',
            f'{name} confirmed the return. How did it go? Leave a review.',
        ),
    }[notification_type]
    if reason:
        message += f' Reason: {reason}'
    return create_notification(
        booking.other_side(actor), notification_type, title, message, sender=actor, related=('booking', booking.pk),
        **_booking_data(
            booking,
            sender_name=name,
            cancellation_reason=reason or None,
            requires_action=notification_type == Type.BOOKING_REQUEST,
        ),
    )


def notify_booking_cancelled_by_system(booking, recipient, reason):
    return create_notification(
        recipient, Type.BOOKING_CANCELLED, f'Booking canceled: {booking.item.name}',
        f'The booking for {_booking_period(booking)} was canceled: {reason}.',
        related=('booking', booking.pk), **_booking_data(booking, cancellation_reason=reason),
    )


def notify_booking_expired(booking):
    title = f'Request expired: {booking.item.name}'
    create_notification(
        booking.requester, Type.BOOKING_EXPIRED, title,
        "The owner didn't answer before the start date, so the request was canceled.",
        related=('booking', booking.pk), **_booking_data(booking),
    )
    create_notification(
        booking.item.owner, Type.BOOKING_EXPIRED, title,
        f"You didn't answer {booking.requester.display_name} before the start date, so the request was canceled.",
        related=('booking', booking.pk), **_booking_data(booking),
    )


# --- Reviews ---

def notify_leave_review(booking):
    """Ask both sides of a finished deal for a review."""
    owner, renter = booking.item.owner, booking.requester
    title, period = f'Leave a review: {booking.item.name}', _booking_period(booking)
    data = _booking_data(booking) | {'url': f'/profile/history?booking_id={booking.pk}&action=review'}
    create_notification(
        owner, Type.REVIEW, title, f'How was {renter.display_name} as a renter? Rental dates: {period}.',
        related=('booking', booking.pk), **data,
    )
    create_notification(
        renter, Type.REVIEW, title, f'How was renting from {owner.display_name}? Rental dates: {period}.',
        related=('booking', booking.pk), **data,
    )


def notify_review_published(review):
    create_notification(
        review.reviewer, Type.REVIEW, 'Your review has been published',
        f'{review.reviewee.display_name} and other users can see it now.',
        related=('review', review.pk), url=f'/public-profiles/{review.reviewee_id}', review_id=review.pk,
    )


# --- Listings ---

def notify_listing_needs_changes(item, reason):
    create_notification(
        item.owner, Type.LISTING, f'Your listing needs a change: {item.name}', reason,
        related=('item', item.pk), url=f'/edit/{item.pk}', item_id=item.pk,
    )


def notify_listing_published(item):
    create_notification(
        item.owner, Type.LISTING, f'Your listing is published: {item.name}', 'We looked at it, and everything is fine.',
        related=('item', item.pk), url=f'/product/{item.pk}', item_id=item.pk,
    )
