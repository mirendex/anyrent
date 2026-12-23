from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from core.media import delete_media

from .models import Category, Item, ItemImage, Subcategory


@receiver(post_save, sender=Item)
def refresh_search_vector(sender, instance, **kwargs):
    instance.update_search_vector()


@receiver(post_delete, sender=ItemImage)
@receiver(post_delete, sender=Category)
@receiver(post_delete, sender=Subcategory)
def delete_image_file(sender, instance, **kwargs):
    delete_media(instance.image.name)
