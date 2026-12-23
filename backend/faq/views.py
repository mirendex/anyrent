from django.db.models import Prefetch
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import FAQCategory, FAQItem
from .serializers import FAQCategorySerializer


class FAQListView(generics.ListAPIView):
    """FAQ categories with their published questions."""

    queryset = FAQCategory.objects.prefetch_related(
        Prefetch('items', FAQItem.objects.filter(is_published=True).order_by('order')),
    )
    serializer_class = FAQCategorySerializer
    permission_classes = [AllowAny]
