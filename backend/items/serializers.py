from rest_framework import serializers

from bookings.models import BookingRequest
from core.media import media_url
from core.models import City, District
from core.serializers import CitySerializer, DistrictSerializer
from core.validators import validate_image_upload
from moderation.models import ListingCheck
from moderation.serializers import ListingCheckSerializer

from .fields import DateRangeListField
from .models import Category, Item, ItemImage, Subcategory, UnavailablePeriod

MAX_PRICE_PER_DAY = 5_000_000
MAX_DESCRIPTION_LENGTH = 5000
# A rental ends later than it starts, and both days count.
MIN_RENTAL_DAYS = 2


class CategoryImageMixin(serializers.Serializer):
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    medium_url = serializers.SerializerMethodField()

    def get_image_url(self, obj):
        return media_url(obj.image)

    def get_thumbnail_url(self, obj):
        return media_url(obj.thumbnail)

    def get_medium_url(self, obj):
        return media_url(obj.medium)


class CategorySerializer(CategoryImageMixin, serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'image', 'image_url', 'thumbnail_url', 'medium_url']


class SubcategorySerializer(CategoryImageMixin, serializers.ModelSerializer):
    class Meta:
        model = Subcategory
        fields = ['id', 'name', 'category', 'image', 'image_url', 'thumbnail_url', 'medium_url']


class ItemImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    medium_url = serializers.SerializerMethodField()
    large_url = serializers.SerializerMethodField()

    class Meta:
        model = ItemImage
        fields = ['id', 'image', 'order', 'item', 'image_url', 'thumbnail_url', 'medium_url', 'large_url']
        read_only_fields = ['item', 'order']
        extra_kwargs = {'image': {'validators': [validate_image_upload]}}

    def get_image_url(self, image):
        return media_url(image.image)

    def get_thumbnail_url(self, image):
        return media_url(image.image_thumbnail)

    def get_medium_url(self, image):
        return media_url(image.image_medium)

    def get_large_url(self, image):
        return media_url(image.image_large)


class UnavailablePeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnavailablePeriod
        fields = ['start_date', 'end_date']


class ActiveBookingSerializer(serializers.ModelSerializer):
    """Booked dates for the public calendar. The requester is not exposed on purpose."""

    class Meta:
        model = BookingRequest
        fields = ['id', 'start_date', 'end_date', 'status']


class ItemSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all())
    city = CitySerializer(read_only=True)
    city_id = serializers.PrimaryKeyRelatedField(queryset=City.objects.all(), source='city', write_only=True)
    district = DistrictSerializer(read_only=True)
    district_id = serializers.PrimaryKeyRelatedField(
        queryset=District.objects.all(), source='district', write_only=True, required=False, allow_null=True,
    )
    description = serializers.CharField(max_length=MAX_DESCRIPTION_LENGTH)
    price_per_day = serializers.IntegerField(min_value=1, max_value=MAX_PRICE_PER_DAY)
    images = ItemImageSerializer(many=True, read_only=True)
    unavailable_periods = DateRangeListField(write_only=True, required=False)
    owner_unavailable_periods = UnavailablePeriodSerializer(source='unavailable_periods', many=True, read_only=True)
    booking_requests_info = ActiveBookingSerializer(source='active_bookings', many=True, read_only=True)

    class Meta:
        model = Item
        fields = [
            'id', 'owner', 'category', 'subcategory', 'name', 'description',
            'price_per_day', 'price_per_week', 'price_per_month', 'deposit',
            'city', 'city_id', 'district', 'district_id',
            'min_rent_duration', 'max_rent_duration',
            'views', 'created_at', 'is_published', 'images',
            'unavailable_periods', 'owner_unavailable_periods', 'booking_requests_info',
        ]
        # Publication is changed by separate actions, see MyItemViewSet.
        read_only_fields = ['owner', 'views', 'is_published']

    def validate(self, attrs):
        def value(name):
            return attrs.get(name, getattr(self.instance, name, None))

        category, subcategory = value('category'), value('subcategory')
        if subcategory and category and subcategory.category_id != category.pk:
            raise serializers.ValidationError({'subcategory': ['This subcategory belongs to another category.']})

        city, district = value('city'), value('district')
        if district and city and district.city_id != city.pk:
            raise serializers.ValidationError({'district_id': ['This district is in another city.']})

        if (value('price_per_week') or 0) > value('price_per_day') * 7:
            raise serializers.ValidationError(
                {'price_per_week': ["The weekly price can't be more than 7 times the daily price."]},
            )
        if (value('price_per_month') or 0) > value('price_per_day') * 30:
            raise serializers.ValidationError(
                {'price_per_month': ["The monthly price can't be more than 30 times the daily price."]},
            )

        max_duration = value('max_rent_duration')
        if max_duration is not None and max_duration < max(value('min_rent_duration') or 0, MIN_RENTAL_DAYS):
            raise serializers.ValidationError(
                {'max_rent_duration': ["The maximum must be at least two days and no shorter than the minimum."]},
            )
        return attrs


class OwnItemSerializer(ItemSerializer):
    """The same listing with the state of its check, which nobody but the owner gets."""

    check = serializers.SerializerMethodField()

    class Meta(ItemSerializer.Meta):
        fields = [*ItemSerializer.Meta.fields, 'check']

    def get_check(self, item):
        """None when the listing is public or nobody asked to publish it."""
        if item.is_published or self.context['request'].user.pk != item.owner_id:
            return None
        check = next((check for check in item.current_checks if check.status != ListingCheck.Status.PASSED), None)
        return check and ListingCheckSerializer(check).data
