from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import receiver

from core.media import delete_media

from .models import CustomUser, UserProfile


@receiver(post_save, sender=CustomUser)
def create_profile(sender, instance, created, raw=False, **kwargs):
    if created and not raw:
        UserProfile.objects.create(user=instance)


@receiver(pre_save, sender=UserProfile)
def delete_replaced_picture(sender, instance, **kwargs):
    if not instance.pk:
        return
    old_name = UserProfile.objects.filter(pk=instance.pk).values_list('profile_picture', flat=True).first()
    if old_name and old_name != instance.profile_picture.name:
        delete_media(old_name)


@receiver(post_delete, sender=UserProfile)
def delete_picture(sender, instance, **kwargs):
    delete_media(instance.profile_picture.name)
