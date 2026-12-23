from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from bookings.models import BookingRequest
from items.models import Item


class Review(models.Model):
    """Review of the other side of a deal.

    Reviews are "blind": a review is hidden until both sides leave theirs or the review period ends,
    so nobody can answer a bad review with a bad review.
    """

    class Status(models.TextChoices):
        PENDING = 'pending', "Waiting to be published"
        PUBLISHED = 'published', "Published"
        HIDDEN = 'hidden', "Hidden by an administrator"

    booking = models.ForeignKey(BookingRequest, on_delete=models.CASCADE, related_name='reviews')
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='given_reviews',
    )
    reviewee = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_reviews',
    )
    item = models.ForeignKey(
        Item, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviews',
    )
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, max_length=500)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "review"
        verbose_name_plural = "reviews"
        ordering = ['-created_at']
        unique_together = ('booking', 'reviewer')

    def __str__(self):
        return f"{self.reviewer} -> {self.reviewee}: {self.rating}"
