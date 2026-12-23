from rest_framework import generics, status
from rest_framework.filters import OrderingFilter
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Notification
from .serializers import MarkReadSerializer, NotificationSerializer


class NotificationPagination(LimitOffsetPagination):
    default_limit = 20
    max_limit = 100


class MyNotificationsMixin:
    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user).select_related('sender__profile')


class NotificationListView(MyNotificationsMixin, generics.ListAPIView):
    serializer_class = NotificationSerializer
    pagination_class = NotificationPagination
    filter_backends = [*generics.ListAPIView.filter_backends, OrderingFilter]
    filterset_fields = ['is_read', 'notification_type']
    ordering_fields = ['created_at']


class NotificationDetailView(MyNotificationsMixin, generics.RetrieveDestroyAPIView):
    serializer_class = NotificationSerializer


class NotificationClearView(APIView):
    def delete(self, request):
        request.user.notifications.all().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationMarkReadView(APIView):
    """Body: {"notification_ids": [1, 2]}. Without ids everything is marked as read."""

    def post(self, request):
        serializer = MarkReadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = services.mark_as_read(request.user.pk, serializer.validated_data.get('notification_ids'))
        return Response({'success': True, 'updated_count': updated})


class NotificationUnreadCountView(APIView):
    def get(self, request):
        return Response({'count': services.unread_count(request.user.pk)})
