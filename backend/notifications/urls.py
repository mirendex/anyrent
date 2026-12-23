from django.urls import path

from . import views

urlpatterns = [
    path('', views.NotificationListView.as_view(), name='notification-list'),
    path('clear_all/', views.NotificationClearView.as_view(), name='notification-clear'),
    path('mark-read/', views.NotificationMarkReadView.as_view(), name='notification-mark-read'),
    path('unread-count/', views.NotificationUnreadCountView.as_view(), name='notification-unread-count'),
    path('<int:pk>/', views.NotificationDetailView.as_view(), name='notification-detail'),
]
