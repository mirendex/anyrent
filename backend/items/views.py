from django.db import transaction
from django.db.models import F, Q
from rest_framework import generics, mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from core.permissions import IsAdminOrReadOnly
from core.validators import validate_image_upload
from moderation import services as moderation

from . import services
from .filters import ItemFilter
from .models import Category, Item, ItemImage, Subcategory
from .serializers import (
    CategorySerializer,
    ItemImageSerializer,
    ItemSerializer,
    OwnItemSerializer,
    SubcategorySerializer,
)


class ItemPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'limit'
    max_page_size = 100


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]


class SubcategoryViewSet(viewsets.ModelViewSet):
    queryset = Subcategory.objects.all()
    serializer_class = SubcategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['category']


class CreateItemPhotosSerializer(serializers.Serializer):
    images = serializers.ListField(
        child=serializers.ImageField(validators=[validate_image_upload]), required=False, default=list,
    )


class ImageOrderSerializer(serializers.Serializer):
    ordered_ids = serializers.ListField(child=serializers.IntegerField())


class MyItemViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Listings of the current user. There is no delete, a listing can only be unpublished."""

    serializer_class = OwnItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Item.objects.filter(owner=self.request.user).with_details().with_check()

    def _response(self, item, **kwargs):
        # Load the listing again: its photos and periods have just changed.
        return Response(self.get_serializer(self.get_queryset().get(pk=item.pk)).data, **kwargs)

    def get_throttles(self):
        # Every check costs money.
        self.throttle_scope = 'publish' if self.action in ('create', 'publish') else None
        return [*super().get_throttles(), ScopedRateThrottle()]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        photos = CreateItemPhotosSerializer(data=request.data)
        photos.is_valid(raise_exception=True)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        periods = serializer.validated_data.pop('unavailable_periods', [])

        item = serializer.save(owner=request.user)
        services.replace_future_periods(item, periods)
        services.add_images(item, photos.validated_data['images'])
        moderation.publish(item)
        return self._response(item, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        """If the text, the category or the price has changed, the listing is hidden until it is published again."""
        # Under a lock, otherwise saving could undo the result of a check that ends at this moment.
        item = generics.get_object_or_404(self.get_queryset().select_for_update(of=('self',)), pk=kwargs['pk'])
        fingerprint = moderation.get_fingerprint(item)
        serializer = self.get_serializer(item, data=request.data, partial=kwargs.get('partial', False))
        serializer.is_valid(raise_exception=True)
        periods = serializer.validated_data.pop('unavailable_periods', None)

        item = serializer.save()
        if periods is not None:
            services.replace_future_periods(item, periods)
        if moderation.get_fingerprint(item) != fingerprint:
            moderation.content_changed(item)
        return self._response(item)

    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        """The listing becomes public after a check, see `check` in the answer."""
        item = self.get_object()
        moderation.publish(item)
        return self._response(item)

    @action(detail=True, methods=['post'])
    def unpublish(self, request, pk=None):
        item = self.get_object()
        moderation.unpublish(item)
        return self._response(item)

    @action(detail=True, methods=['post'])
    def ask_a_person(self, request, pk=None):
        item = self.get_object()
        moderation.ask_a_person(item)
        return self._response(item)

    @action(detail=True, methods=['patch'], url_path='images/reorder')
    def reorder_images(self, request, pk=None):
        """Body: {"ordered_ids": [3, 1, 2]}."""
        serializer = ImageOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = self.get_object()
        services.reorder_images(item, serializer.validated_data['ordered_ids'])
        images = item.images.order_by('order')
        return Response(ItemImageSerializer(images, many=True, context=self.get_serializer_context()).data)


class ItemImageViewSet(mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """Photos of the current user's listing. A new set of photos has to be checked, so the listing is hidden."""

    serializer_class = ItemImageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ItemImage.objects.filter(item=self.kwargs['item_id'], item__owner=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        item = generics.get_object_or_404(
            Item.objects.select_for_update(), pk=self.kwargs['item_id'], owner=self.request.user,
        )
        serializer.instance = services.add_images(item, [serializer.validated_data['image']])[0]
        moderation.content_changed(item)

    @transaction.atomic
    def perform_destroy(self, image):
        item = Item.objects.select_for_update().get(pk=image.item_id)
        image.delete()
        moderation.content_changed(item)


class PublicItemListView(generics.ListAPIView):
    queryset = Item.objects.public().with_details()
    serializer_class = ItemSerializer
    permission_classes = [AllowAny]
    pagination_class = ItemPagination
    filterset_class = ItemFilter


class PublicItemDetailView(generics.RetrieveAPIView):
    """A published listing, or a hidden one when its owner or an admin asks for it."""

    serializer_class = OwnItemSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Item.objects.filter(owner__is_active=True).with_details().with_check()
        user = self.request.user
        if user.is_authenticated and user.is_staff:
            return queryset
        return queryset.filter(Q(is_published=True) | Q(owner=user.pk))


class ItemViewCounterView(APIView):
    """The page of a listing was opened. Views of the owner are not counted."""

    permission_classes = [AllowAny]

    def post(self, request, pk):
        Item.objects.public().filter(pk=pk).exclude(owner=request.user.pk).update(views=F('views') + 1)
        return Response(status=status.HTTP_204_NO_CONTENT)
