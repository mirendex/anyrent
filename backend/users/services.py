import logging

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from bookings.models import BookingRequest
from core.consumers import close_connections
from core.exceptions import DomainError
from moderation.services import content_changed
from notifications.models import Notification
from notifications.services import notify_booking_cancelled_by_system

from .phone import normalize_phone
from .verification import SessionCode, send_code

User = get_user_model()
logger = logging.getLogger(__name__)

REGISTRATION_KEY = 'registration'
PASSWORD_RESET_KEY = 'password_reset'
MAX_CODES_PER_HOUR = 5


def _send_code_or_fail(phone_number, code):
    # Every code costs money and disturbs the owner of the number, whatever address the requests come from.
    counter = f'codes-sent:{phone_number}'
    cache.add(counter, 0, timeout=60 * 60)
    if cache.incr(counter) > MAX_CODES_PER_HOUR:
        raise DomainError(
            'Too many code requests for this number. Try again in an hour.', 'too_many_codes', status_code=429,
        )
    channel = send_code(phone_number, code)
    if channel is None:
        raise DomainError("The code couldn't be sent. Try again later.", 'send_code_failed')
    return channel


def start_registration(session, phone_number, password, first_name=''):
    """Send a confirmation code. The account is created only after the code is confirmed."""
    try:
        phone_number = normalize_phone(phone_number)
    except ValidationError as error:
        raise DomainError(error.message, 'invalid_phone_format') from error

    if User.objects.filter(phone_number=phone_number).exists():
        raise DomainError('There is already an account with this phone number.', 'user_exists')

    try:
        validate_password(password)
    except ValidationError as error:
        raise DomainError(' '.join(error.messages), 'weak_password') from error

    # Sessions are stored in the database, so only the password hash goes there.
    code = SessionCode(session, REGISTRATION_KEY).create(
        phone_number=phone_number, password_hash=make_password(password), first_name=first_name,
    )
    return _send_code_or_fail(phone_number, code)


@transaction.atomic
def confirm_registration(session, code):
    pending = SessionCode(session, REGISTRATION_KEY)
    payload = pending.payload
    if payload is None:
        raise DomainError('The confirmation has expired. Create the account again.', 'registration_required')
    if not pending.verify(code):
        raise DomainError('Wrong code.', 'invalid_code')
    if User.objects.filter(phone_number=payload['phone_number']).exists():
        raise DomainError('There is already an account with this phone number.', 'user_exists')

    user = User.objects.create(phone_number=payload['phone_number'], password=payload['password_hash'])
    user.profile.first_name = payload['first_name']
    user.profile.save()
    pending.clear()
    return user


def start_password_reset(session, phone_number):
    code = SessionCode(session, PASSWORD_RESET_KEY).create(phone_number=phone_number)
    return _send_code_or_fail(phone_number, code)


def check_password_reset_code(session, phone_number, code):
    """Raise an error unless the code was sent to this phone number and is still valid."""
    pending = SessionCode(session, PASSWORD_RESET_KEY)
    payload = pending.payload
    if payload is None or payload['phone_number'] != phone_number or not pending.verify(code):
        raise DomainError('The code is wrong or has expired.', 'invalid_code')


def reset_password(session, phone_number, code, new_password):
    check_password_reset_code(session, phone_number, code)
    set_password(User.objects.get(phone_number=phone_number), new_password)
    SessionCode(session, PASSWORD_RESET_KEY).clear()


def set_password(user, new_password):
    """Change the password and sign the user out on all devices."""
    user.set_password(new_password)
    user.save(update_fields=['password'])
    end_sessions(user)


def end_sessions(user):
    """Revoke the refresh tokens, stop push messages and close open WebSockets."""
    BlacklistedToken.objects.bulk_create(
        [BlacklistedToken(token=token) for token in OutstandingToken.objects.filter(user=user)],
        ignore_conflicts=True,
    )
    user.push_subscriptions.all().delete()
    transaction.on_commit(lambda: close_connections(user.pk))


@transaction.atomic
def delete_account(user):
    """Anonymize the account instead of removing it: chats and finished deals stay readable for others."""
    if user.deleted_at:
        return
    if _user_bookings(user).filter(
        status=BookingRequest.Status.APPROVED, start_date__lte=timezone.localdate(),
    ).exists():
        raise DomainError(
            "You can't delete your account during a rental. Wait until the return is confirmed.",
            'active_rental',
        )

    # The same order of locks as at the end of a listing check: the listing first, then its owner.
    items = list(user.items.select_for_update().order_by('pk'))
    now = timezone.now()
    user.is_active = False
    user.deleted_at = now
    user.email = None
    user.phone_number = f'deleted_{user.pk}_{int(now.timestamp())}'[:20]
    user.save(update_fields=['is_active', 'deleted_at', 'email', 'phone_number'])

    profile = user.profile
    profile.first_name = ''
    profile.last_name = ''
    profile.bio = ''
    profile.city = None
    profile.profile_picture = None
    profile.save()

    for item in items:
        content_changed(item)
    # They contain the name of the user.
    Notification.objects.filter(sender=user).delete()
    _cancel_active_bookings(user)
    end_sessions(user)
    logger.info('Account %s was deleted by its owner', user.pk)


def _user_bookings(user):
    return BookingRequest.objects.filter(Q(item__owner=user) | Q(requester=user))


def _cancel_active_bookings(user):
    bookings = _user_bookings(user).filter(
        status__in=BookingRequest.ACTIVE_STATUSES,
    ).select_related('requester', 'item__owner')
    for booking in bookings:
        BookingRequest.objects.filter(pk=booking.pk).update(
            status=BookingRequest.Status.CANCELLED, updated_at=timezone.now(),
        )
        booking.status = BookingRequest.Status.CANCELLED
        if booking.requester_id == user.pk:
            recipient, role = booking.item.owner, 'renter'
        else:
            recipient, role = booking.requester, 'owner'
        notify_booking_cancelled_by_system(booking, recipient, reason=f'the {role} deleted their account')
