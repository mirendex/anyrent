from django.conf import settings
from django.db import models

from .findings import TITLES


class ListingCheck(models.Model):
    """One check of one version of a listing."""

    class Status(models.TextChoices):
        CHECKING = 'checking', "Checking"
        PASSED = 'passed', "Passed"
        NEEDS_CHANGES = 'needs_changes', "Needs changes"
        IN_REVIEW = 'in_review', "Waiting for a person"

    item = models.ForeignKey('items.Item', on_delete=models.CASCADE, related_name='checks', verbose_name="listing")
    fingerprint = models.CharField(max_length=64, help_text="Hash of the content that was checked.")
    is_current = models.BooleanField(default=True, help_text="Off when the listing has changed since the check.")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.CHECKING)
    findings = models.JSONField(default=list, blank=True)
    error = models.CharField(max_length=100, blank=True, help_text="Why the model gave no answer.")
    asked_by_owner = models.BooleanField(default=False, help_text="The owner disagrees with the model.")
    note = models.TextField("message to the owner", blank=True)
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    model = models.CharField(max_length=100, blank=True)
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "listing check"
        verbose_name_plural = "listing checks"
        ordering = ['-created_at']
        indexes = [models.Index(fields=['item', 'fingerprint'])]
        constraints = [
            models.UniqueConstraint(
                fields=['item'], condition=models.Q(is_current=True), name='moderation_one_current_check',
            ),
        ]

    def __str__(self):
        return f"{self.item.name}: {self.get_status_display()}"

    @property
    def titled_findings(self):
        return [{'title': TITLES[finding['type']], **finding} for finding in self.findings]
