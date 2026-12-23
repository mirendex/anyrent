from rest_framework import serializers

from items.models import Item
from items.serializers import ItemSerializer
from users.serializers import UserSummarySerializer

from .models import BookingRequest


class BookingCreateSerializer(serializers.Serializer):
    item = serializers.PrimaryKeyRelatedField(queryset=Item.objects.public())
    start_date = serializers.DateField()
    end_date = serializers.DateField()

    def validate(self, attrs):
        if attrs['start_date'] >= attrs['end_date']:
            raise serializers.ValidationError({'end_date': 'The end date must be after the start date.'})
        return attrs


class BookingStatusSerializer(serializers.Serializer):
    # Completed and expired have their own rules and cannot be set directly.
    status = serializers.ChoiceField(choices=[
        BookingRequest.Status.APPROVED, BookingRequest.Status.REJECTED, BookingRequest.Status.CANCELLED,
    ])
    reason = serializers.CharField(max_length=500, required=False, allow_blank=True, default='')


class BookingSerializer(serializers.ModelSerializer):
    owner_id = serializers.IntegerField(source='item.owner_id')
    item_details = ItemSerializer(source='item')
    requester_details = UserSummarySerializer(source='requester')
    owner_details = UserSummarySerializer(source='item.owner')
    review_deadline = serializers.DateField()
    has_my_review = serializers.SerializerMethodField()
    other_review_details = serializers.SerializerMethodField()

    class Meta:
        model = BookingRequest
        fields = [
            'id', 'status', 'start_date', 'end_date', 'total_price', 'deposit', 'created_at', 'updated_at',
            'requester', 'owner_id', 'item',
            'item_details', 'requester_details', 'owner_details',
            'has_my_review', 'other_review_details', 'review_deadline',
        ]
        read_only_fields = fields

    def _reviews_by_author(self, booking):
        # The queryset is prefetched in the views.
        return {review.reviewer_id: review for review in booking.reviews.all()}

    def get_has_my_review(self, booking):
        return self.context['request'].user.pk in self._reviews_by_author(booking)

    def get_other_review_details(self, booking):
        """Review of the other side. It stays hidden until it is published."""
        author = booking.other_side(self.context['request'].user)
        review = self._reviews_by_author(booking).get(author.pk)
        if review is None or review.status != review.Status.PUBLISHED:
            return None
        return {
            'id': review.pk,
            'rating': review.rating,
            'comment': review.comment,
            'status': review.status,
            'reviewer_name': author.display_name,
            'created_at': review.created_at.isoformat(),
        }
