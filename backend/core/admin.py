from django.contrib import admin

from .models import City, District


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'region', 'country')
    search_fields = ('name', 'region')
    fields = ('name', 'region', 'country')


@admin.register(District)
class DistrictAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'city')
    search_fields = ('name', 'city__name')
    list_filter = ('city',)
    list_select_related = ('city',)
