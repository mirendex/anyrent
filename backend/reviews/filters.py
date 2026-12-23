import django_filters as filters


class ReviewFilter(filters.FilterSet):
    reviewee_id = filters.NumberFilter()
    reviewer_id = filters.NumberFilter()
    item_id = filters.NumberFilter()
