from django.contrib import admin
from django.urls import reverse
from django.utils.html import format_html

from moderation import services as moderation

from .models import Category, Item, ItemImage, Subcategory, UnavailablePeriod


class ImagePreviewMixin:
    @admin.display(description="Preview")
    def image_preview(self, obj):
        if not obj.image:
            return "No photo"
        return format_html('<img src="{}" style="max-height: 50px; max-width: 50px;">', obj.thumbnail.url)


@admin.register(Category)
class CategoryAdmin(ImagePreviewMixin, admin.ModelAdmin):
    list_display = ('id', 'name', 'order', 'image_preview')
    list_editable = ('order',)
    search_fields = ('name',)
    fields = ('name', 'order', 'image')


@admin.register(Subcategory)
class SubcategoryAdmin(ImagePreviewMixin, admin.ModelAdmin):
    list_display = ('id', 'name', 'category', 'image_preview')
    list_filter = ('category',)
    list_select_related = ('category',)
    search_fields = ('name', 'category__name')
    fields = ('name', 'category', 'image')


class ItemImageInline(admin.TabularInline):
    model = ItemImage
    extra = 0


class UnavailablePeriodInline(admin.TabularInline):
    model = UnavailablePeriod
    extra = 0


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'name', 'owner_link', 'category', 'subcategory', 'price_per_day', 'city', 'is_published', 'created_at',
    )
    list_filter = ('is_published', 'category', 'city', 'created_at')
    list_select_related = ('owner', 'category', 'subcategory', 'city')
    list_per_page = 25
    search_fields = ('name', 'description', 'owner__phone_number', 'city__name')
    # Published with the actions, so there is a record of who has decided.
    readonly_fields = ('is_published', 'created_at', 'views')
    raw_id_fields = ('owner',)
    date_hierarchy = 'created_at'
    inlines = [ItemImageInline, UnavailablePeriodInline]
    actions = ['publish_items', 'unpublish_items']
    fieldsets = (
        (None, {
            'fields': ('name', 'owner', 'category', 'subcategory', 'description', 'is_published'),
        }),
        ("Price and terms", {
            'fields': (
                'price_per_day', 'price_per_week', 'price_per_month', 'deposit',
                'min_rent_duration', 'max_rent_duration',
            ),
        }),
        ("Location", {'fields': ('city', 'district')}),
        ("Statistics", {'fields': ('views', 'created_at'), 'classes': ('collapse',)}),
    )

    def save_model(self, request, item, form, change):
        if change:
            # The form was opened a while ago, and the owner or a check may have changed this since then.
            item.is_published = Item.objects.select_for_update().get(pk=item.pk).is_published
        super().save_model(request, item, form, change)

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        moderation.content_changed_by_staff(form.instance)

    @admin.display(description="Owner", ordering='owner')
    def owner_link(self, item):
        url = reverse('admin:users_customuser_change', args=[item.owner_id])
        return format_html('<a href="{}">{}</a>', url, item.owner)

    @admin.action(description="Publish selected listings")
    def publish_items(self, request, queryset):
        for item in queryset:
            moderation.approve(item, request.user)
        self.message_user(request, f"Published: {len(queryset)}.")

    @admin.action(description="Unpublish selected listings")
    def unpublish_items(self, request, queryset):
        for item in queryset:
            moderation.return_to_owner(item, request.user, note='A moderator has unpublished this listing.')
        self.message_user(request, f"Unpublished: {len(queryset)}.")
