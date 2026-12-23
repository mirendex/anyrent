from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from items.models import Item

# After this many days since the rental was completed neither side can leave a review.
REVIEW_WINDOW = timedelta(days=14)


class BookingRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', "Waiting for approval"
        APPROVED = 'approved', "Approved"
        REJECTED = 'rejected', "Declined"
        CANCELLED = 'cancelled', "Cancelled"
        COMPLETED = 'completed', "Completed"
        EXPIRED = 'expired', "Expired"

    ACTIVE_STATUSES = (Status.PENDING, Status.APPROVED)

    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='booking_requests',
    )
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='booking_requests')
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    # Terms at the moment of the request, see pricing.get_price_details.
    total_price = models.PositiveIntegerField()
    price_per_day = models.PositiveIntegerField()
    deposit = models.PositiveIntegerField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "booking"
        verbose_name_plural = "bookings"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['item', 'start_date', 'end_date']),
            models.Index(fields=['item', 'status']),
        ]

    def __str__(self):
        return f"{self.item} ({self.start_date} - {self.end_date})"

    def clean(self):
        if self.start_date and self.end_date and self.start_date >= self.end_date:
            raise ValidationError({'end_date': 'The end date must be after the start date.'})

    @property
    def review_deadline(self):
        """Last day for a review, None until the rental is completed."""
        return timezone.localdate(self.completed_at) + REVIEW_WINDOW if self.completed_at else None

    def is_participant(self, user):
        return user.pk in (self.requester_id, self.item.owner_id)

    def other_side(self, user):
        return self.item.owner if user.pk == self.requester_id else self.requester
