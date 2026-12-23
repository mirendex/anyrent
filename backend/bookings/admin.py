from django.contrib import admin

from .models import BookingRequest


@admin.register(BookingRequest)
class BookingRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'item', 'requester', 'start_date', 'end_date', 'status', 'created_at')
    list_filter = ('status', 'created_at')
    list_select_related = ('item', 'requester')
    search_fields = ('item__name', 'requester__phone_number', 'item__owner__phone_number')
    raw_id_fields = ('item', 'requester')
    readonly_fields = ('created_at', 'updated_at')
