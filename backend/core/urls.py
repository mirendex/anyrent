from django.urls import path

from . import views

urlpatterns = [
    path('cities/', views.CityListView.as_view(), name='city-list'),
    path('cities/<int:pk>/', views.CityDetailView.as_view(), name='city-detail'),
    path('districts/', views.DistrictListView.as_view(), name='district-list'),
    path('geoip/city/', views.GeoIPCityView.as_view(), name='geoip-city'),
]
