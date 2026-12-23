from django.contrib import admin

from .models import Chat, Message


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display = ('id', 'participant_list', 'item', 'created_at', 'last_message_at')
    list_filter = ('created_at', 'last_message_at')
    list_select_related = ('item',)
    search_fields = ('participants__phone_number', 'item__name')
    raw_id_fields = ('participants', 'item')

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related('participants')

    @admin.display(description="Participants")
    def participant_list(self, chat):
        return ', '.join(user.phone_number for user in chat.participants.all())


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'chat', 'sender', 'recipient', 'preview', 'created_at', 'is_read')
    list_filter = ('is_read', 'created_at')
    list_select_related = ('chat', 'sender', 'recipient')
    search_fields = ('content', 'sender__phone_number', 'recipient__phone_number')
    raw_id_fields = ('chat', 'sender', 'recipient')
