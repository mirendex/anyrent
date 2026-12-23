from rest_framework import serializers

from bookings.models import BookingRequest
from users.serializers import UserSummarySerializer

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    booking = serializers.PrimaryKeyRelatedField(queryset=BookingRequest.objects.all(), write_only=True)
    reviewer_details = UserSummarySerializer(source='reviewer', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True, default=None)

    class Meta:
        model = Review
        fields = [
            'id', 'booking', 'reviewer_id', 'reviewee_id', 'item_id', 'item_name',
            'rating', 'comment', 'status', 'created_at', 'reviewer_details',
        ]
        read_only_fields = ['status']
