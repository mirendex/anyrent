from django.db.models.signals import post_delete
from django.dispatch import receiver

from core.media import delete_media

from .models import Message


@receiver(post_delete, sender=Message)
def delete_attachment(sender, instance, **kwargs):
    delete_media(instance.attachment.name)
