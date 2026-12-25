from datetime import timedelta
from io import BytesIO
from itertools import count

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from PIL import Image

from bookings.models import BookingRequest
from bookings.pricing import get_price_details
from core.models import City
from items.models import Category, Item, Subcategory

PASSWORD = 'Str0ng-Passw0rd'

_phones = count(12125550101)


def day(offset):
    """The date `offset` days from today."""
    return timezone.localdate() + timedelta(days=offset)


def make_user(first_name='', **kwargs):
    kwargs.setdefault('phone_number', str(next(_phones)))
    user = get_user_model().objects.create_user(password=PASSWORD, **kwargs)
    if first_name:
        user.profile.first_name = first_name
        user.profile.save()
    return user


def make_city(name='New York'):
    return City.objects.get_or_create(name=name, region=name, country='United States')[0]


def make_item(owner, name='Mountain bike', **kwargs):
    kwargs.setdefault('city', make_city())
    if 'category' not in kwargs:
        kwargs['category'] = Category.objects.get_or_create(name='Sports')[0]
        kwargs['subcategory'] = Subcategory.objects.get_or_create(name='Bikes', category=kwargs['category'])[0]
    kwargs.setdefault('description', 'Description')
    kwargs.setdefault('price_per_day', 500)
    kwargs.setdefault('is_published', True)
    return Item.objects.create(owner=owner, name=name, **kwargs)


def make_booking(requester, item, start=5, end=7, status=BookingRequest.Status.PENDING):
    completed_at = None
    if status == BookingRequest.Status.COMPLETED:
        completed_at = timezone.now() + timedelta(days=end)
    return BookingRequest.objects.create(
        requester=requester, item=item, start_date=day(start), end_date=day(end), status=status,
        completed_at=completed_at, **get_price_details(item, day(start), day(end)),
    )


def image_file(name='photo.png', image_format='PNG', size=(20, 20), **save_options):
    buffer = BytesIO()
    Image.new('RGB', size, 'blue').save(buffer, image_format, **save_options)
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=f'image/{image_format.lower()}')


def pdf_file(name='contract.pdf', content=b'%PDF-1.4 test'):
    return SimpleUploadedFile(name, content, content_type='application/pdf')
