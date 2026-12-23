from django.contrib import admin

from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'notification_type', 'recipient', 'sender', 'title', 'is_read', 'created_at')
    list_filter = ('notification_type', 'is_read', 'created_at')
    list_select_related = ('recipient', 'sender')
    list_per_page = 25
    search_fields = ('title', 'message', 'recipient__phone_number', 'sender__phone_number')
    raw_id_fields = ('recipient', 'sender')
    readonly_fields = ('created_at',)
    date_hierarchy = 'created_at'
