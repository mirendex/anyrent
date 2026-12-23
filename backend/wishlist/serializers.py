from rest_framework import serializers

from items.models import Item
from items.serializers import ItemSerializer

from .models import Wishlist


class WishlistSerializer(serializers.ModelSerializer):
    item = serializers.PrimaryKeyRelatedField(queryset=Item.objects.public())
    item_details = ItemSerializer(source='item', read_only=True)

    class Meta:
        model = Wishlist
        fields = ['id', 'user', 'item', 'item_details']
        read_only_fields = ['user']

    def to_representation(self, entry):
        data = super().to_representation(entry)
        if not (entry.item.is_published and entry.item.owner.is_active):
            # The card stays in the favorites with a mark, but the rest is not public any more.
            data['item_details'].update(is_published=False, description='')
        return data
