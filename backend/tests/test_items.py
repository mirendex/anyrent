import json
from unittest.mock import patch

from PIL import ExifTags, Image

from bookings.models import BookingRequest
from core.models import City, District
from items.models import Category, Item, ItemImage, Subcategory, UnavailablePeriod

from .base import ApiTestCase
from .factories import day, image_file, make_booking, make_city, make_item, make_user


def names(response):
    return [item['name'] for item in response.data['results']]


class CatalogTests(ApiTestCase):
    url = '/api/v1/public-items/'

    def setUp(self):
        super().setUp()
        self.owner = make_user('Ben')
        self.bike = make_item(self.owner, price_per_day=700)
        tools = Category.objects.create(name='Tools')
        self.drill = make_item(
            self.owner, 'Cordless drill', category=tools, city=make_city('Chicago'), price_per_day=300,
        )

    def test_hidden_listings_are_not_shown(self):
        make_item(self.owner, 'Draft', is_published=False)
        make_item(make_user(is_active=False), 'Foreign')
        self.assertCountEqual(names(self.client.get(self.url)), ['Mountain bike', 'Cordless drill'])

    def test_filters(self):
        cases = {
            f'city={self.drill.city_id}': ['Cordless drill'],
            f'category={self.bike.category_id}': ['Mountain bike'],
            f'subcategory={self.bike.subcategory_id}': ['Mountain bike'],
            'min_price=500': ['Mountain bike'],
            'max_price=500': ['Cordless drill'],
            f'id__in={self.bike.pk},999': ['Mountain bike'],
            f'exclude_id={self.bike.pk}': ['Cordless drill'],
            f'owner={self.owner.pk + 1}': [],
            'ordering=price_per_day': ['Cordless drill', 'Mountain bike'],
            'ordering=-price_per_day': ['Mountain bike', 'Cordless drill'],
        }
        for query, expected in cases.items():
            with self.subTest(query):
                self.assertEqual(names(self.client.get(f'{self.url}?{query}')), expected)

    def test_invalid_filter(self):
        self.assertEqual(self.client.get(f'{self.url}?city=abc').status_code, 400)

    def test_page_size(self):
        response = self.client.get(f'{self.url}?limit=1')
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(len(response.data['results']), 1)
        self.assertIsNotNone(response.data['next'])

    def test_only_free_listings_for_dates(self):
        renter = make_user()
        make_booking(renter, self.bike, 5, 7, BookingRequest.Status.APPROVED)
        make_booking(renter, self.drill, 5, 7, BookingRequest.Status.PENDING)
        query = f'?start_date={day(6)}&end_date={day(8)}'
        self.assertEqual(names(self.client.get(self.url + query)), ['Cordless drill'])

        UnavailablePeriod.objects.create(item=self.drill, start_date=day(8), end_date=day(8))
        self.assertEqual(names(self.client.get(self.url + query)), [])
        self.assertEqual(len(names(self.client.get(f'{self.url}?start_date={day(9)}&end_date={day(10)}'))), 2)

    def test_search_understands_word_forms_and_typos(self):
        for query in ('bikes', 'biking mountains', 'moutain bike', 'sport'):
            with self.subTest(query):
                self.assertEqual(names(self.client.get(self.url, {'search': query})), ['Mountain bike'])
        self.assertEqual(names(self.client.get(self.url, {'search': 'fridge'})), [])

    def test_search_puts_the_best_match_first(self):
        make_item(self.owner, 'Helmet', description='Goes well with a mountain bike')
        self.assertEqual(names(self.client.get(self.url, {'search': 'bike'}))[0], 'Mountain bike')

    def test_explicit_ordering_wins_over_relevance(self):
        make_item(self.owner, 'Bike', price_per_day=900)
        response = self.client.get(self.url, {'search': 'bike', 'ordering': 'price_per_day'})
        self.assertEqual(names(response), ['Mountain bike', 'Bike'])


class PublicItemTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.owner = make_user()
        self.item = make_item(self.owner)
        self.url = f'/api/v1/public-items/{self.item.pk}/'

    def test_views_are_counted_for_everybody_but_the_owner(self):
        self.client.get(self.url)
        self.client.post(f'{self.url}view/')
        self.login(self.owner)
        self.client.post(f'{self.url}view/')
        self.item.refresh_from_db()
        self.assertEqual(self.item.views, 1)

    def test_calendar_does_not_expose_the_renter(self):
        make_booking(make_user('Anna'), self.item)
        booking = self.client.get(self.url).data['booking_requests_info'][0]
        self.assertEqual(set(booking), {'id', 'start_date', 'end_date', 'status'})

    def test_unpublished_item_is_visible_only_to_its_owner(self):
        Item.objects.update(is_published=False)
        response = self.client.get(self.url)
        self.assertEqual((response.status_code, response.data['detail']), (404, 'Not found.'))
        self.login(make_user())
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.login(self.owner)
        self.assertEqual(self.client.get(self.url).status_code, 200)

    def test_item_of_a_blocked_user(self):
        self.owner.is_active = False
        self.owner.save()
        self.assertEqual(self.client.get(self.url).status_code, 404)


class MyItemTests(ApiTestCase):
    url = '/api/v1/items/'

    def setUp(self):
        super().setUp()
        self.owner = make_user()
        self.city = make_city()
        self.category = Category.objects.create(name='Sports')
        self.login(self.owner)

    def payload(self, **data):
        return {
            'name': 'Tent', 'description': 'Sleeps three', 'price_per_day': 400,
            'city_id': self.city.pk, 'category': self.category.pk, **data,
        }

    def test_create_with_photos_and_blocked_dates(self):
        periods = [
            {'start_date': str(day(3)), 'end_date': str(day(5))}, {'start_date': str(day(4)), 'end_date': str(day(8))},
        ]
        response = self.client.post(self.url, self.payload(
            images=[image_file('1.png'), image_file('2.png')], unavailable_periods=json.dumps(periods),
        ), format='multipart')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['owner'], self.owner.pk)
        self.assertTrue(response.data['is_published'])
        self.assertEqual([image['order'] for image in response.data['images']], [0, 1])
        self.assertEqual(
            [dict(period) for period in response.data['owner_unavailable_periods']],
            [{'start_date': str(day(3)), 'end_date': str(day(8))}],
        )

    def test_photos_lose_their_name_and_metadata(self):
        exif = Image.Exif()
        exif[ExifTags.Base.Make] = 'Camera'
        exif.get_ifd(ExifTags.IFD.GPSInfo)[ExifTags.GPS.GPSLatitudeRef] = 'N'
        photo = image_file('home address.jpg', 'JPEG', exif=exif)
        self.client.post(self.url, self.payload(images=[photo]), format='multipart')
        saved = ItemImage.objects.get().image
        self.assertNotIn('home', saved.name)
        with Image.open(saved) as image:
            self.assertFalse(image.getexif())

    def test_huge_picture_is_rejected(self):
        with patch('core.validators.MAX_PIXELS', 100):
            response = self.client.post(self.url, self.payload(images=[image_file()]), format='multipart')
        self.assertEqual(response.status_code, 400)

    def test_validation(self):
        other_subcategory = Subcategory.objects.create(
            name='Drills', category=Category.objects.create(name='Tools'),
        )
        other_district = District.objects.create(name='Downtown', city=City.objects.create(name='Chicago'))
        cases = {
            'price_per_day': 10**10,
            'price_per_week': 400 * 7 + 1,
            'price_per_month': 400 * 30 + 1,
            'max_rent_duration': 1,
            'subcategory': other_subcategory.pk,
            'district_id': other_district.pk,
            'unavailable_periods': json.dumps([{'start_date': str(day(5)), 'end_date': str(day(3))}]),
        }
        for field, value in cases.items():
            with self.subTest(field):
                response = self.client.post(self.url, self.payload(**{field: value}), format='multipart')
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)
        self.assertFalse(Item.objects.exists())

    def test_blocked_dates_are_replaced_on_edit(self):
        item = make_item(self.owner)
        UnavailablePeriod.objects.create(item=item, start_date=day(-9), end_date=day(-8))
        UnavailablePeriod.objects.create(item=item, start_date=day(2), end_date=day(3))
        periods = json.dumps([{'start_date': str(day(10)), 'end_date': str(day(12))}])

        response = self.client.patch(f'{self.url}{item.pk}/', {'unavailable_periods': periods}, format='multipart')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(
            list(item.unavailable_periods.values_list('start_date', flat=True)), [day(-9), day(10)],
        )
        self.client.patch(f'{self.url}{item.pk}/', {'unavailable_periods': '[]'}, format='multipart')
        self.assertEqual(item.unavailable_periods.count(), 1)

    def test_optional_prices_can_be_cleared(self):
        item = make_item(self.owner, price_per_week=1000, deposit=500)
        self.client.patch(f'{self.url}{item.pk}/', {'price_per_week': '', 'deposit': ''}, format='multipart')
        item.refresh_from_db()
        self.assertIsNone(item.price_per_week)
        self.assertIsNone(item.deposit)

    def test_toggle_publish(self):
        item = make_item(self.owner)
        self.assertFalse(self.client.patch(f'{self.url}{item.pk}/toggle_publish/').data['is_published'])
        self.assertTrue(self.client.patch(f'{self.url}{item.pk}/toggle_publish/').data['is_published'])

    def test_foreign_items_are_out_of_reach(self):
        item = make_item(make_user())
        url = f'{self.url}{item.pk}/'
        self.assertEqual(self.client.get(self.url).data, [])
        self.assertEqual(self.client.patch(url, {'name': 'Mine'}).status_code, 404)
        self.assertEqual(self.client.patch(f'{url}toggle_publish/').status_code, 404)
        self.assertEqual(self.client.post(f'{url}images/', {'image': image_file()}).status_code, 404)

    def test_items_cannot_be_deleted(self):
        item = make_item(self.owner)
        self.assertEqual(self.client.delete(f'{self.url}{item.pk}/').status_code, 405)

    def test_authentication_is_required(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)


class ItemImageTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.owner = make_user()
        self.item = make_item(self.owner)
        self.url = f'/api/v1/items/{self.item.pk}/images/'
        self.login(self.owner)

    def upload(self, file=None):
        return self.client.post(self.url, {'image': file or image_file()}, format='multipart')

    def test_upload_reorder_delete(self):
        ids = [self.upload().data['id'] for _ in range(3)]
        response = self.client.patch(f'{self.url}reorder/', {'ordered_ids': ids[::-1]}, format='json')
        self.assertEqual([image['id'] for image in response.data], ids[::-1])

        image = ItemImage.objects.get(pk=ids[0]).image
        self.assertEqual(self.client.delete(f'{self.url}{ids[0]}/').status_code, 204)
        self.assertFalse(image.storage.exists(image.name))
        self.assertEqual(self.item.images.count(), 2)

    def test_reorder_with_a_foreign_image(self):
        foreign = ItemImage.objects.create(item=make_item(make_user()), image=image_file())
        response = self.client.patch(f'{self.url}reorder/', {'ordered_ids': [foreign.pk]}, format='json')
        self.assertEqual(response.data['code'], 'unknown_image')

    def test_not_an_image(self):
        fake = image_file()
        fake.file.write(b'<script>alert(1)</script>')
        fake.file.truncate()
        self.assertEqual(self.upload(fake).status_code, 400)

    def test_limit(self):
        ItemImage.objects.bulk_create(ItemImage(item=self.item, image='x.png', order=order) for order in range(20))
        self.assertEqual(self.upload().data['code'], 'too_many_images')


class CategoryTests(ApiTestCase):
    def test_everybody_reads_and_only_staff_writes(self):
        category = Category.objects.create(name='Sports')
        Subcategory.objects.create(name='Bikes', category=category)
        self.assertEqual(len(self.client.get('/api/v1/categories/').data), 1)
        self.assertEqual(len(self.client.get(f'/api/v1/subcategories/?category={category.pk}').data), 1)

        self.assertEqual(self.client.post('/api/v1/categories/', {'name': 'New'}).status_code, 401)
        self.login(make_user())
        self.assertEqual(self.client.post('/api/v1/categories/', {'name': 'New'}).status_code, 403)
        self.login(make_user(is_staff=True))
        self.assertEqual(self.client.post('/api/v1/categories/', {'name': 'New'}).status_code, 201)
