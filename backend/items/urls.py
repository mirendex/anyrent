from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register('categories', views.CategoryViewSet, basename='category')
router.register('subcategories', views.SubcategoryViewSet, basename='subcategory')
router.register('items', views.MyItemViewSet, basename='item')
router.register(r'items/(?P<item_id>\d+)/images', views.ItemImageViewSet, basename='item-image')

urlpatterns = [
    path('', include(router.urls)),
    path('public-items/', views.PublicItemListView.as_view(), name='public-item-list'),
    path('public-items/<int:pk>/', views.PublicItemDetailView.as_view(), name='public-item-detail'),
    path('public-items/<int:pk>/view/', views.ItemViewCounterView.as_view(), name='public-item-view'),
]
