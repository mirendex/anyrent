from django.db import transaction
from django.utils import timezone
from django.utils.formats import date_format
from rest_framework.exceptions import PermissionDenied

from bookings.models import REVIEW_WINDOW, BookingRequest
from core.exceptions import DomainError
from notifications.services import notify_review_published

from .models import Review


@transaction.atomic
def create_review(reviewer, booking, rating, comment=''):
    # The lock makes two simultaneous reviews of one deal see each other.
    booking = BookingRequest.objects.select_for_update(of=('self',)).select_related(
        'requester', 'item__owner',
    ).get(pk=booking.pk)
    if not booking.is_participant(reviewer):
        raise PermissionDenied("You aren't part of this booking.")
    if booking.status != BookingRequest.Status.COMPLETED:
        raise DomainError('You can leave a review once the rental is completed.', 'booking_not_completed')
    if timezone.localdate() > booking.review_deadline:
        raise DomainError(
            f'The time to leave a review ended on {date_format(booking.review_deadline)}.', 'review_period_expired',
        )
    if booking.reviews.filter(reviewer=reviewer).exists():
        raise DomainError("You've already reviewed this booking.", 'review_already_exists')

    review = Review.objects.create(
        booking=booking, reviewer=reviewer, reviewee=booking.other_side(reviewer), item=booking.item,
        rating=rating, comment=comment,
    )
    if booking.reviews.count() == 2:
        _publish(booking.reviews.all())
        review.refresh_from_db()
    return review


def publish_overdue_reviews():
    """Publish reviews that were left without an answer until the end of the review period."""
    last_completion = timezone.localdate() - REVIEW_WINDOW
    return _publish(Review.objects.filter(booking__completed_at__date__lt=last_completion))


@transaction.atomic
def _publish(reviews):
    pending = list(
        reviews.filter(status=Review.Status.PENDING)
        .select_for_update(of=('self',))
        .select_related('reviewer', 'reviewee__profile', 'item'),
    )
    Review.objects.filter(pk__in=[review.pk for review in pending]).update(status=Review.Status.PUBLISHED)
    for review in pending:
        notify_review_published(review)
    return len(pending)
