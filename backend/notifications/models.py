from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Type(models.TextChoices):
        MESSAGE = 'message', "New message"
        BOOKING_REQUEST = 'booking_request', "Booking request"
        BOOKING_APPROVED = 'booking_approved', "Booking approved"
        BOOKING_REJECTED = 'booking_rejected', "Booking declined"
        BOOKING_CANCELLED = 'booking_cancelled', "Booking cancelled"
        BOOKING_COMPLETED = 'booking_completed', "Booking completed"
        BOOKING_EXPIRED = 'booking_expired', "Booking expired"
        REVIEW = 'review', "Review"
        LISTING = 'listing', "Listing check"
        SYSTEM = 'system', "System notification"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications',
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='sent_notifications',
    )
    notification_type = models.CharField(max_length=20, choices=Type.choices)
    title = models.CharField(max_length=255)
    message = models.TextField()
    related_object_id = models.PositiveIntegerField(null=True, blank=True)
    related_object_type = models.CharField(max_length=50, null=True, blank=True)
    data = models.JSONField(default=dict, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "notification"
        verbose_name_plural = "notifications"
        ordering = ['-created_at']
        indexes = [models.Index(fields=['recipient', 'is_read'])]

    def __str__(self):
        return f"{self.title} -> {self.recipient}"
