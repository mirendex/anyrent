from django.conf import settings
from django.db import models

from items.models import Item


class Wishlist(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='wishlists')
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='wishlisted_by')

    class Meta:
        verbose_name = "favorite"
        verbose_name_plural = "favorites"
        ordering = ['-id']
        unique_together = ('user', 'item')

    def __str__(self):
        return f"{self.user}: {self.item}"
