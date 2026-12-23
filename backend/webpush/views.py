from django.conf import settings
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import EndpointSerializer, PushSubscriptionSerializer


class PushSubscriptionListView(generics.ListCreateAPIView):
    serializer_class = PushSubscriptionSerializer

    def get_queryset(self):
        return self.request.user.push_subscriptions.all()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PushSubscriptionDeleteView(APIView):
    """Body: {"endpoint": "..."}. The browser knows only the endpoint, not the id."""

    def delete(self, request):
        serializer = EndpointSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.push_subscriptions.filter(endpoint=serializer.validated_data['endpoint']).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class VapidKeyView(APIView):
    """The key is passed to PushManager.subscribe() in the browser."""

    permission_classes = [AllowAny]

    def get(self, request):
        if not settings.WEBPUSH_VAPID_PUBLIC_KEY:
            return Response(
                {'detail': "Push notifications aren't set up."}, status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response({'public_key': settings.WEBPUSH_VAPID_PUBLIC_KEY})
