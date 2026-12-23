from django.db.models import Prefetch
from rest_framework import mixins, viewsets

from core.exceptions import DomainError
from items.models import Item

from .models import Wishlist
from .serializers import WishlistSerializer


class WishlistViewSet(
    mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet,
):
    serializer_class = WishlistSerializer
    filterset_fields = ['item']

    def get_queryset(self):
        return Wishlist.objects.filter(user=self.request.user).prefetch_related(
            Prefetch('item', Item.objects.with_details().select_related('owner')),
        )

    def perform_create(self, serializer):
        entry, created = Wishlist.objects.get_or_create(
            user=self.request.user, item=serializer.validated_data['item'],
        )
        if not created:
            raise DomainError('This item is already in your favorites.', 'already_in_wishlist')
        serializer.instance = entry
