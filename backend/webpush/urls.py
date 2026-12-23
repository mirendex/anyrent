from django.urls import path

from . import views

urlpatterns = [
    path('vapid_key/', views.VapidKeyView.as_view(), name='vapid-key'),
    path('subscriptions/', views.PushSubscriptionListView.as_view(), name='push-subscription-list'),
    path('subscriptions/delete/', views.PushSubscriptionDeleteView.as_view(), name='push-subscription-delete'),
]
