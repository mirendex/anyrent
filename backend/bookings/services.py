"""Booking life cycle.

pending -> approved | rejected (owner), cancelled (renter), expired (no answer before the start date)
approved -> cancelled (either side, before the start date), completed (owner, when the item is returned,
            or automatically if the owner has forgotten to confirm the return)
"""
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from core.exceptions import DomainError
from items.models import Item
from notifications.services import notify_booking, notify_booking_expired, notify_leave_review

from .models import BookingRequest
from .pricing import get_price_details, get_rental_days

Status = BookingRequest.Status

# One day more than the client allows, because of leap years and time zones.
BOOKING_HORIZON = timedelta(days=366)
AUTO_COMPLETE_AFTER = timedelta(days=7)


def _overlapping(queryset, start_date, end_date):
    return queryset.filter(start_date__lte=end_date, end_date__gte=start_date)


def _lock_item(item_id):
    """Serialize bookings of one item, so two overlapping requests cannot both pass the checks."""
    return Item.objects.select_for_update(of=('self',)).select_related('owner').get(pk=item_id)


def _get_locked(booking_id):
    booking = BookingRequest.objects.select_related('requester', 'item__owner').filter(pk=booking_id).first()
    if booking is None:
        raise DomainError('Booking not found.', 'booking_not_found', status_code=404)
    _lock_item(booking.item_id)
    booking.refresh_from_db(fields=['status'])
    return booking


@transaction.atomic
def create_booking(requester, item, start_date, end_date):
    item = _lock_item(item.pk)
    if not item.is_published:
        raise DomainError('This listing is no longer available.', 'item_unavailable')
    if start_date < timezone.localdate():
        raise DomainError('The start date is in the past.', 'past_dates')
    if end_date > timezone.localdate() + BOOKING_HORIZON:
        raise DomainError('You can only book up to a year ahead.', 'too_far')
    days = get_rental_days(start_date, end_date)
    if days < item.min_rent_duration:
        raise DomainError(f'The minimum rental is {item.min_rent_duration} days.', 'too_short')
    if item.max_rent_duration and days > item.max_rent_duration:
        raise DomainError(f'The maximum rental is {item.max_rent_duration} days.', 'too_long')
    if item.owner_id == requester.pk:
        raise DomainError("You can't rent your own item.", 'own_item_booking')
    if item.booking_requests.filter(requester=requester, status__in=BookingRequest.ACTIVE_STATUSES).exists():
        raise DomainError(
            'You already have an active request or booking for this item.', 'duplicate_booking_request',
        )
    if _overlapping(item.unavailable_periods, start_date, end_date).exists():
        raise DomainError('The owner has blocked some of these dates.', 'item_unavailable')
    if _overlapping(item.booking_requests.filter(status=Status.APPROVED), start_date, end_date).exists():
        raise DomainError('Someone else has already booked these dates.', 'booking_conflict')

    booking = BookingRequest.objects.create(
        requester=requester, item=item, start_date=start_date, end_date=end_date,
        **get_price_details(item, start_date, end_date),
    )
    notify_booking(booking, 'booking_request', actor=requester)
    return booking


def _allowed_statuses(booking, user):
    is_owner = user.pk == booking.item.owner_id
    if booking.status == Status.PENDING:
        return {Status.APPROVED, Status.REJECTED} if is_owner else {Status.CANCELLED}
    if booking.status == Status.APPROVED and booking.start_date > timezone.localdate():
        return {Status.CANCELLED}
    return set()


def _check_can_be_approved(booking):
    """The calendar may have changed since the request was sent."""
    dates = booking.start_date, booking.end_date
    if booking.start_date < timezone.localdate():
        raise DomainError("The start date has already passed, so the request can't be approved.", 'past_dates')
    if _overlapping(booking.item.unavailable_periods, *dates).exists():
        raise DomainError(
            "You blocked these dates in the calendar, so the request can't be approved.",
            'item_unavailable_on_approve',
        )
    if _overlapping(booking.item.booking_requests.filter(status=Status.APPROVED), *dates).exists():
        raise DomainError(
            "You've already approved another booking for these dates.",
            'booking_conflict_on_approve',
        )


@transaction.atomic
def change_status(booking_id, user, new_status, reason=''):
    booking = _get_locked(booking_id)
    if not booking.is_participant(user) or new_status not in _allowed_statuses(booking, user):
        raise PermissionDenied(
            f'A booking can\'t change from "{booking.get_status_display()}" to "{Status(new_status).label}".',
        )
    if new_status == Status.APPROVED:
        _check_can_be_approved(booking)

    booking.status = new_status
    booking.save(update_fields=['status', 'updated_at'])
    notify_booking(booking, f'booking_{new_status}', actor=user, reason=reason)
    return booking


@transaction.atomic
def confirm_return(booking_id, user):
    """The owner confirms that the item is back, after that both sides can leave a review."""
    booking = _get_locked(booking_id)
    if user.pk != booking.item.owner_id:
        raise PermissionDenied('Only the owner can confirm the return.')
    if booking.status != Status.APPROVED:
        raise DomainError(
            f'A booking with the status "{booking.get_status_display()}" can\'t be completed.',
            'invalid_status_for_completion',
        )
    if booking.start_date > timezone.localdate():
        raise DomainError("The rental hasn't started yet.", 'rental_not_started')
    notify_booking(booking, 'booking_completed', actor=user)
    _complete(booking)
    return booking


def _complete(booking):
    booking.status = Status.COMPLETED
    booking.completed_at = timezone.now()
    booking.save(update_fields=['status', 'completed_at', 'updated_at'])
    notify_leave_review(booking)


def check_agreement_is_available(booking):
    """The agreement has the phone numbers of both sides, so the owner has to approve the request first."""
    if booking.status not in (Status.APPROVED, Status.COMPLETED):
        raise DomainError(
            'The agreement is available once the booking is approved.', 'agreement_unavailable', status_code=403,
        )


def _process_each(bookings, action):
    """Run `action` for every booking in its own transaction, skipping those that have just changed."""
    processed = 0
    for booking_id, status in list(bookings.values_list('pk', 'status')):
        with transaction.atomic():
            booking = _get_locked(booking_id)
            if booking.status == status:
                action(booking)
                processed += 1
    return processed


def expire_unanswered_bookings():
    """Close pending requests whose start date has passed. Returns how many were closed."""
    def expire(booking):
        booking.status = Status.EXPIRED
        booking.save(update_fields=['status', 'updated_at'])
        notify_booking_expired(booking)

    return _process_each(
        BookingRequest.objects.filter(status=Status.PENDING, start_date__lt=timezone.localdate()), expire,
    )


def complete_forgotten_rentals():
    """Complete rentals whose return the owner did not confirm. Otherwise the renter could never leave a review."""
    last_end_date = timezone.localdate() - AUTO_COMPLETE_AFTER
    return _process_each(
        BookingRequest.objects.filter(status=Status.APPROVED, end_date__lt=last_end_date), _complete,
    )
