import django_filters as filters
from django.contrib.postgres.search import SearchQuery, SearchRank, TrigramSimilarity
from django.db.models import F, Q
from django.db.models.functions import Coalesce, Greatest

from .models import SEARCH_CONFIG, Item

MIN_SIMILARITY = 0.2


class NumberInFilter(filters.BaseInFilter, filters.NumberFilter):
    """Comma-separated ids: ?id__in=1,2,3."""


class ItemFilter(filters.FilterSet):
    """Catalog filters, shared by the API and the server-side rendered catalog page."""

    owner = filters.NumberFilter(field_name='owner_id')
    id__in = NumberInFilter(field_name='id', lookup_expr='in')
    exclude_id = filters.NumberFilter(field_name='id', exclude=True)
    min_price = filters.NumberFilter(field_name='price_per_day', lookup_expr='gte')
    max_price = filters.NumberFilter(field_name='price_per_day', lookup_expr='lte')
    start_date = filters.DateFilter(method='filter_availability')
    end_date = filters.DateFilter(method='filter_availability')
    search = filters.CharFilter(method='filter_search')
    # Declared last, so an explicit ordering wins over the search relevance.
    ordering = filters.OrderingFilter(fields=['price_per_day', 'deposit', 'created_at', 'views'])

    class Meta:
        model = Item
        fields = ['category', 'subcategory', 'city', 'district']

    def filter_availability(self, queryset, name, value):
        start = self.form.cleaned_data.get('start_date')
        end = self.form.cleaned_data.get('end_date')
        # Both dates are needed, so the filter is applied once, for the second one.
        if name == 'end_date' and start and end:
            return queryset.available_between(start, end)
        return queryset

    def filter_search(self, queryset, name, value):
        """Full-text search for exact words plus trigram similarity for typos."""
        query = SearchQuery(value, config=SEARCH_CONFIG, search_type='websearch')
        return queryset.annotate(
            rank=Coalesce(SearchRank(F('search_vector'), query), 0.0),
            similarity=Greatest(
                TrigramSimilarity('name', value),
                TrigramSimilarity('category__name', value),
                TrigramSimilarity('subcategory__name', value),
            ),
        ).filter(
            Q(search_vector=query) | Q(similarity__gt=MIN_SIMILARITY),
        ).order_by('-similarity', '-rank', '-created_at')
