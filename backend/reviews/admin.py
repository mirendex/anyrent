from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'booking', 'reviewer', 'reviewee', 'item', 'rating', 'status', 'created_at')
    list_filter = ('status', 'rating', 'created_at')
    list_select_related = ('booking__item', 'reviewer', 'reviewee', 'item')
    search_fields = (
        'comment', 'item__name',
        'reviewer__phone_number', 'reviewer__profile__first_name',
        'reviewee__phone_number', 'reviewee__profile__first_name',
    )
    raw_id_fields = ('booking', 'reviewer', 'reviewee', 'item')
    readonly_fields = ('created_at', 'updated_at')
    actions = ['publish_reviews', 'hide_reviews']

    @admin.action(description="Publish selected reviews")
    def publish_reviews(self, request, queryset):
        self.message_user(request, f"Published: {queryset.update(status=Review.Status.PUBLISHED)}.")

    @admin.action(description="Hide selected reviews")
    def hide_reviews(self, request, queryset):
        self.message_user(request, f"Hidden: {queryset.update(status=Review.Status.HIDDEN)}.")
