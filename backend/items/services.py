from django.db import transaction
from django.utils import timezone

from core.exceptions import DomainError
from core.images import compress_image

from .models import ItemImage, UnavailablePeriod

MAX_IMAGES_PER_ITEM = 20


def replace_future_periods(item, periods):
    """Replace blocked dates that are not over yet. Past periods stay as history."""
    today = timezone.localdate()
    item.unavailable_periods.filter(end_date__gte=today).delete()
    UnavailablePeriod.objects.bulk_create(
        UnavailablePeriod(item=item, start_date=period['start_date'], end_date=period['end_date'])
        for period in _merge_overlapping(periods)
        if period['end_date'] >= today
    )


def _merge_overlapping(periods):
    merged = []
    for period in sorted(periods, key=lambda period: period['start_date']):
        if merged and period['start_date'] <= merged[-1]['end_date']:
            merged[-1]['end_date'] = max(merged[-1]['end_date'], period['end_date'])
        else:
            merged.append(dict(period))
    return merged


def add_images(item, files):
    if item.images.count() + len(files) > MAX_IMAGES_PER_ITEM:
        raise DomainError(f'You can add up to {MAX_IMAGES_PER_ITEM} photos.', 'too_many_images')
    last_image = item.images.last()
    first_order = last_image.order + 1 if last_image else 0
    return [
        ItemImage.objects.create(item=item, image=compress_image(file, max_side=2048, quality=85), order=order)
        for order, file in enumerate(files, start=first_order)
    ]


@transaction.atomic
def reorder_images(item, image_ids):
    """Put the listed images first, in the given order. Images that are not listed follow them."""
    images = {image.pk: image for image in item.images.all()}
    unknown = set(image_ids) - images.keys()
    if unknown:
        raise DomainError(f'Unknown image ids: {sorted(unknown)}', 'unknown_image')

    order = list(dict.fromkeys(image_ids))
    order += [pk for pk in images if pk not in order]
    for position, pk in enumerate(order):
        images[pk].order = position
    ItemImage.objects.bulk_update(images.values(), ['order'])
