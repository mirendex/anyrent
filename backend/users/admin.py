from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import CustomUser, UserProfile


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = ('phone_number', 'email', 'is_staff', 'is_active', 'deleted_at')
    list_filter = ('is_staff', 'is_active', 'deleted_at')
    search_fields = ('phone_number', 'email')
    ordering = ('phone_number',)
    fieldsets = (
        (None, {'fields': ('phone_number', 'email', 'password')}),
        ("Permissions", {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ("Dates", {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('phone_number', 'email', 'password1', 'password2', 'is_staff', 'is_active'),
        }),
    )


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'first_name', 'city', 'is_verified')
    search_fields = ('user__phone_number', 'first_name', 'last_name')
    list_filter = ('is_verified',)
    list_select_related = ('user', 'city')
    raw_id_fields = ('user',)
