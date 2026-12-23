from django.conf import settings
from django.db import models
from django.utils import timezone

from core.media import RandomFileName
from items.models import Item

MAX_MESSAGE_LENGTH = 5000


class Chat(models.Model):
    """A dialog of two users about an item. A chat without an item is a dialog with support."""

    participants = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='chats')
    item = models.ForeignKey(Item, on_delete=models.SET_NULL, null=True, blank=True, related_name='chats')
    created_at = models.DateTimeField(auto_now_add=True)
    last_message_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        verbose_name = "chat"
        verbose_name_plural = "chats"
        ordering = ['-last_message_at']

    def __str__(self):
        return f"Chat {self.pk}"


class Message(models.Model):
    chat = models.ForeignKey(Chat, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages',
    )
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_messages',
    )
    content = models.TextField(blank=True)
    attachment = models.FileField(upload_to=RandomFileName('chat_attachments'), blank=True, null=True)
    attachment_filename = models.CharField(max_length=255, blank=True)
    attachment_mime_type = models.CharField(max_length=100, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    temp_id = models.CharField(
        max_length=36, blank=True, null=True, help_text="Id made by the client before the server has answered",
    )

    class Meta:
        verbose_name = "message"
        verbose_name_plural = "messages"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['chat', '-created_at']),
            models.Index(fields=['recipient', 'is_read']),
        ]
        constraints = [
            models.UniqueConstraint(fields=['chat', 'sender', 'temp_id'], name='unique_temp_id_of_sender'),
        ]

    def __str__(self):
        return f"{self.sender} -> {self.recipient}: {self.preview}"

    @property
    def preview(self):
        if not self.content:
            return '[Attachment]'
        return self.content if len(self.content) <= 100 else f'{self.content[:100]}...'
