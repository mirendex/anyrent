from rest_framework import generics
from rest_framework.permissions import IsAuthenticatedOrReadOnly

from . import services
from .filters import ReviewFilter
from .models import Review
from .serializers import ReviewSerializer


class ReviewListView(generics.ListCreateAPIView):
    """Published reviews, usually filtered by ?reviewee_id= or ?item_id=."""

    queryset = Review.objects.filter(status=Review.Status.PUBLISHED).select_related('reviewer__profile', 'item')
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    filterset_class = ReviewFilter

    def perform_create(self, serializer):
        serializer.instance = services.create_review(self.request.user, **serializer.validated_data)
