from django.conf import settings
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVector, SearchVectorField
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Value
from imagekit.models import ImageSpecField
from imagekit.processors import ResizeToFill, ResizeToFit, Transpose

from core.media import RandomFileName
from core.models import City, District

SEARCH_CONFIG = 'english'


class Category(models.Model):
    name = models.CharField(max_length=255, unique=True)
    order = models.PositiveIntegerField(default=0, help_text="Categories with lower numbers come first.")
    image = models.ImageField(upload_to=RandomFileName('category_images'), blank=True, null=True)
    thumbnail = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFill(100, 100)], format='WEBP', options={'quality': 75},
    )
    medium = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFit(400, 400)], format='WEBP', options={'quality': 85},
    )

    class Meta:
        verbose_name_plural = "categories"
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class Subcategory(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='subcategories')
    name = models.CharField(max_length=255)
    image = models.ImageField(upload_to=RandomFileName('subcategory_images'), blank=True, null=True)
    thumbnail = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFill(100, 100)], format='WEBP', options={'quality': 75},
    )
    medium = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFit(400, 300)], format='WEBP', options={'quality': 80},
    )

    class Meta:
        verbose_name_plural = "subcategories"
        ordering = ['name']
        unique_together = ('category', 'name')

    def __str__(self):
        return f"{self.category.name} - {self.name}"


class ItemQuerySet(models.QuerySet):
    def public(self):
        """Listings that visitors can see."""
        return self.filter(is_published=True, owner__is_active=True)

    def available_between(self, start, end):
        """Listings that are free for the whole period."""
        from bookings.models import BookingRequest

        overlap = {'start_date__lte': end, 'end_date__gte': start}
        return self.exclude(
            pk__in=UnavailablePeriod.objects.filter(**overlap).values('item_id'),
        ).exclude(
            pk__in=BookingRequest.objects.filter(status=BookingRequest.Status.APPROVED, **overlap).values('item_id'),
        )

    def with_details(self):
        """Load everything ItemSerializer needs."""
        from bookings.models import BookingRequest

        return self.select_related('city', 'district').prefetch_related(
            'images',
            'unavailable_periods',
            models.Prefetch(
                'booking_requests',
                queryset=BookingRequest.objects.filter(status__in=BookingRequest.ACTIVE_STATUSES),
                to_attr='active_bookings',
            ),
        )

    def with_check(self):
        """Load the check that OwnItemSerializer shows to the owner."""
        from moderation.models import ListingCheck

        return self.prefetch_related(
            models.Prefetch('checks', queryset=ListingCheck.objects.filter(is_current=True), to_attr='current_checks'),
        )


class Item(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='items')
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='items')
    subcategory = models.ForeignKey(
        Subcategory, on_delete=models.SET_NULL, null=True, blank=True, related_name='items',
    )
    name = models.CharField(max_length=255)
    description = models.TextField()
    price_per_day = models.PositiveIntegerField()
    price_per_week = models.PositiveIntegerField(blank=True, null=True)
    price_per_month = models.PositiveIntegerField(blank=True, null=True)
    deposit = models.PositiveIntegerField(blank=True, null=True)
    city = models.ForeignKey(City, on_delete=models.PROTECT, related_name='items')
    district = models.ForeignKey(District, on_delete=models.SET_NULL, null=True, blank=True, related_name='items')
    min_rent_duration = models.PositiveIntegerField(default=1)
    max_rent_duration = models.PositiveIntegerField(null=True, blank=True)
    # Changed only by moderation.services, after a check.
    is_published = models.BooleanField(default=False)
    views = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    search_vector = SearchVectorField(null=True, editable=False)

    objects = ItemQuerySet.as_manager()

    class Meta:
        verbose_name = "listing"
        verbose_name_plural = "listings"
        ordering = ['-created_at']
        indexes = [
            GinIndex(fields=['search_vector'], name='items_item_vector_gin_idx'),
        ]

    def __str__(self):
        return self.name

    def update_search_vector(self):
        """Rebuild the full-text index of this listing, the most important fields get the highest weight."""
        parts = [
            (self.name, 'A'),
            (self.description, 'B'),
            (self.category, 'B'),
            (self.subcategory and self.subcategory.name, 'C'),
            (self.city, 'D'),
            (self.district and self.district.name, 'D'),
        ]
        vectors = [
            SearchVector(Value(str(text)), weight=weight, config=SEARCH_CONFIG) for text, weight in parts if text
        ]
        combined = vectors[0]
        for vector in vectors[1:]:
            combined += vector
        Item.objects.filter(pk=self.pk).update(search_vector=combined)


class ItemImage(models.Model):
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to=RandomFileName('item_photos'))
    order = models.PositiveIntegerField(default=0)
    image_thumbnail = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFill(300, 300)], format='WEBP', options={'quality': 70},
    )
    image_medium = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFit(800, 800)], format='WEBP', options={'quality': 70},
    )
    image_large = ImageSpecField(
        source='image', processors=[Transpose(), ResizeToFit(1200, 1200)], format='WEBP', options={'quality': 90},
    )

    class Meta:
        verbose_name = "listing photo"
        verbose_name_plural = "listing photos"
        ordering = ['order']

    def __str__(self):
        return f"{self.item.name} #{self.order}"


class UnavailablePeriod(models.Model):
    """Days the owner has blocked in the calendar, both ends included."""

    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='unavailable_periods')
    start_date = models.DateField()
    end_date = models.DateField()

    class Meta:
        ordering = ['start_date']

    def __str__(self):
        return f"{self.item.name}: {self.start_date} - {self.end_date}"

    def clean(self):
        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValidationError({'end_date': "The end date can't be before the start date."})
