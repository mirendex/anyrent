from django.db.models import Prefetch, Q
from django.http import HttpResponse
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.response import Response

from items.models import Item

from . import services
from .agreement import render_agreement
from .models import BookingRequest
from .serializers import BookingCreateSerializer, BookingSerializer, BookingStatusSerializer


class BookingViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Bookings where the user is either the renter or the owner of the item."""

    serializer_class = BookingSerializer
    filter_backends = [*viewsets.GenericViewSet.filter_backends, OrderingFilter]
    filterset_fields = ['status', 'item']
    ordering_fields = ['created_at', 'start_date', 'end_date']

    def get_queryset(self):
        user = self.request.user
        return BookingRequest.objects.filter(
            Q(requester=user) | Q(item__owner=user),
        ).select_related('requester__profile').prefetch_related(
            Prefetch('item', Item.objects.with_details().select_related('owner__profile', 'category', 'subcategory')),
            'reviews',
        )

    def _response(self, booking, **kwargs):
        return Response(self.get_serializer(self.get_queryset().get(pk=booking.pk)).data, **kwargs)

    def create(self, request):
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = services.create_booking(request.user, **serializer.validated_data)
        return self._response(booking, status=status.HTTP_201_CREATED)

    def partial_update(self, request, pk=None):
        """Approve, reject or cancel. Body: {"status": "cancelled", "reason": "..."}."""
        serializer = BookingStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        booking = services.change_status(self.get_object().pk, request.user, data['status'], data['reason'])
        return self._response(booking)

    @action(detail=True, methods=['post'])
    def confirm_return(self, request, pk=None):
        return self._response(services.confirm_return(self.get_object().pk, request.user))

    @action(detail=True)
    def download_agreement(self, request, pk=None):
        booking = self.get_object()
        services.check_agreement_is_available(booking)
        return HttpResponse(
            render_agreement(booking),
            content_type='application/pdf',
            headers={'Content-Disposition': f'attachment; filename="anyrent-rental-agreement-{booking.pk}.pdf"'},
        )
