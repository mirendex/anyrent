import json
import re
import tempfile
from pathlib import Path

from django.test import override_settings

from bookings.models import BookingRequest
from items.models import Item
from reviews.models import Review

from .base import ApiTestCase
from .factories import make_booking, make_city, make_item, make_user

INDEX_HTML = '<html><head><!-- SEO_META_TAGS --></head><body><div id="root"></div></body></html>'


class SeoTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        (Path(directory.name) / 'index.html').write_text(INDEX_HTML, encoding='utf-8')
        settings = override_settings(FRONTEND_BUILD_DIR=Path(directory.name))
        settings.enable()
        self.addCleanup(settings.disable)

    def page(self, url, status=200):
        response = self.client.get(url)
        self.assertEqual(response.status_code, status)
        return response.content.decode()

    def script(self, html, script_id):
        match = re.search(rf'<script id="{script_id}"[^>]*>(.*?)</script>', html, re.DOTALL)
        return json.loads(match.group(1)) if match else None


class PageTests(SeoTestCase):
    def test_client_side_routes(self):
        for path in ('/', '/faq', '/about/', '/categories', '/rent-out', '/catalog', '/search?search=drill'):
            with self.subTest(path):
                html = self.page(path)
                self.assertIn('<title>', html)
                self.assertIn('<div id="root">', html)

    def test_private_pages_are_not_indexed(self):
        for path in ('/auth', '/profile', '/profile/listings/edit/5', '/messages/7', '/create', '/edit/5'):
            with self.subTest(path):
                self.assertIn('content="noindex, follow"', self.page(path))

    def test_unknown_pages(self):
        for path in ('/unknown', '/product/999/', '/product/abc', '/public-profiles/999/', '/api/v1/unknown/'):
            with self.subTest(path):
                self.assertIn('Page not found', self.page(path, status=404))

    def test_frontend_is_not_built(self):
        with override_settings(FRONTEND_BUILD_DIR=Path('/nonexistent')):
            self.page('/', status=503)


class ProductPageTests(SeoTestCase):
    def test_product(self):
        owner, renter = make_user('Ben'), make_user('Anna')
        item = make_item(owner)
        booking = make_booking(renter, item, status=BookingRequest.Status.COMPLETED)
        Review.objects.create(
            booking=booking, reviewer=renter, reviewee=owner, item=item, rating=4, comment='Great',
            status='published',
        )
        html = self.page(f'/product/{item.pk}/')
        self.assertIn('Mountain bike for rent in New York, $500 per day', html)

        schema = self.script(html, 'page-schema-json-ld')[0]
        self.assertEqual(schema['aggregateRating'], {
            '@type': 'AggregateRating', 'ratingValue': '4.0', 'reviewCount': '1',
        })
        self.assertEqual(schema['review'][0]['author']['name'], 'Anna')

    def test_initial_data_matches_the_api(self):
        item = make_item(make_user())
        html = self.page(f'/product/{item.pk}/')
        self.assertEqual(
            self.script(html, 'initial-page-data'), self.client.get(f'/api/v1/public-items/{item.pk}/').json(),
        )

    def test_user_content_is_escaped(self):
        attack = '"></title><script>alert(1)</script>'
        item = make_item(make_user(), attack, description='</script><script>alert(2)</script>')
        html = self.page(f'/product/{item.pk}/')
        self.assertNotIn('<script>alert', html)
        self.assertEqual(self.script(html, 'initial-page-data')['name'], attack)

    def test_hidden_product(self):
        item = make_item(make_user(), is_published=False)
        self.page(f'/product/{item.pk}/', status=404)


class ProfilePageTests(SeoTestCase):
    def test_profile(self):
        user = make_user('Ben')
        make_item(user)
        html = self.page(f'/public-profiles/{user.pk}/')
        self.assertIn('Ben&#x27;s listings | AnyRent', html)
        data = self.script(html, 'initial-page-data')
        self.assertEqual(data, self.client.get(f'/api/v1/public-profiles/{user.pk}/').json())


class CatalogPageTests(SeoTestCase):
    def setUp(self):
        super().setUp()
        self.item = make_item(make_user())

    def test_texts_depend_on_filters(self):
        city, category, subcategory = self.item.city_id, self.item.category_id, self.item.subcategory_id
        cases = {
            f'/catalog?city={city}': 'All listings in New York',
            f'/catalog?category={category}&city={city}': 'Sports for rent in New York, from $500 per day',
            f'/catalog?category={category}&subcategory={subcategory}': 'Bikes for rent, from $500 per day',
            '/search?search=bike': '&quot;bike&quot; for rent | AnyRent',
        }
        for url, title in cases.items():
            with self.subTest(url):
                html = self.page(url)
                self.assertIn(title, html)
                self.assertEqual(self.script(html, 'initial-page-data')['count'], 1)

    def test_bad_query_does_not_break_the_page(self):
        self.page('/catalog?city=abc&category=²&page=xyz&ordering=owner__phone_number&min_price=-&start_date=1')

    def test_empty_and_following_pages_are_not_indexed(self):
        empty = make_city('Chicago')
        self.assertIn('noindex', self.page(f'/catalog?city={empty.pk}'))
        for _ in range(12):
            make_item(self.item.owner)
        self.assertNotIn('noindex', self.page('/catalog'))
        second = self.page('/catalog?page=2&ordering=price_per_day')
        self.assertIn('noindex', second)
        self.assertIn('<link rel="canonical" href="https://anyrent.test/catalog">', second)


class LinkTests(SeoTestCase):
    def test_huge_ids(self):
        number = '9' * 5000
        self.page(f'/product/{number}', status=404)
        self.page(f'/catalog?city={number}')

    def test_host_header_does_not_get_into_the_page(self):
        make_item(make_user())
        html = self.client.get('/catalog', headers={'host': 'localhost:666'}).content.decode()
        self.assertIn('https://anyrent.test/catalog', html)
        self.assertNotIn('localhost', html)

    def test_unknown_parameters_are_not_canonical(self):
        html = self.page('/catalog?utm_source=x&min_price=5&page=1')
        self.assertIn('<link rel="canonical" href="https://anyrent.test/catalog?min_price=5">', html)


class SitemapTests(SeoTestCase):
    def test_only_public_pages(self):
        item = make_item(make_user())
        hidden = make_item(make_user(), city=make_city('Chicago'), is_published=False)
        xml = self.page('/sitemap.xml')
        self.assertIn(f'<loc>https://anyrent.test/product/{item.pk}/<', xml)
        self.assertIn(f'/catalog?category={item.category_id}&amp;city={item.city_id}<', xml)
        self.assertIn(f'/public-profiles/{item.owner_id}/<', xml)
        self.assertNotIn(f'/product/{hidden.pk}/<', xml)
        self.assertNotIn(f'/public-profiles/{hidden.owner_id}/<', xml)
        self.assertEqual(Item.objects.count(), 2)
        self.assertIn('Sitemap: https://anyrent.test/sitemap.xml', self.page('/robots.txt'))
