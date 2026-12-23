from io import StringIO
from unittest.mock import Mock, patch

from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, override_settings

from core.models import District
from core.text import count, format_price
from faq.models import FAQCategory, FAQItem

from .base import ApiTestCase
from .factories import make_city, make_user


class FAQTests(ApiTestCase):
    def test_answers_are_cleaned_and_drafts_are_hidden(self):
        category = FAQCategory.objects.create(name='General')
        FAQItem.objects.create(category=category, question='How?', answer='<b>This way</b><script>alert(1)</script>')
        FAQItem.objects.create(category=category, question='Draft', answer='-', is_published=False)
        items = self.client.get('/api/v1/faq/').data[0]['items']
        self.assertEqual([item['question'] for item in items], ['How?'])
        self.assertNotIn('<script>', items[0]['answer'])


class ErrorTests(ApiTestCase):
    def test_body_that_is_not_an_object(self):
        self.login(make_user())
        for url in ('register/', 'password/reset/request/', 'notifications/mark-read/'):
            with self.subTest(url):
                self.assertEqual(self.client.post(f'/api/v1/{url}', [1], format='json').status_code, 400)


class CityTests(ApiTestCase):
    def test_districts_of_a_city(self):
        new_york, chicago = make_city(), make_city('Chicago')
        District.objects.create(city=new_york, name='SoHo')
        District.objects.create(city=chicago, name='Pilsen')
        cities = self.client.get('/api/v1/cities/').data
        self.assertCountEqual([city['name'] for city in cities], ['New York', 'Chicago'])
        districts = self.client.get(f'/api/v1/districts/?city={chicago.pk}').data
        self.assertEqual([district['name'] for district in districts], ['Pilsen'])

    def detect(self, ip, answer=None):
        response = Mock(json=Mock(return_value=answer or {}))
        with patch('core.geoip.requests.get', return_value=response) as get:
            return self.client.get('/api/v1/geoip/city/', REMOTE_ADDR=ip), get

    def test_geoip(self):
        make_city()
        response, _ = self.detect('8.8.8.8', {'city': 'New York', 'country_name': 'United States'})
        self.assertEqual(response.data['name'], 'New York')
        for answer in ({'city': 'New York', 'country_name': 'Canada'}, {'error': True, 'reason': 'RateLimited'}):
            with self.subTest(answer):
                response, _ = self.detect('8.8.8.8', answer)
                self.assertEqual(response.status_code, 404)

    def test_private_addresses_are_not_sent_to_the_geoip_service(self):
        response, get = self.detect('192.168.0.1')
        self.assertEqual(response.status_code, 404)
        get.assert_not_called()


class TextTests(SimpleTestCase):
    def test_price(self):
        self.assertEqual([format_price(5), format_price(1500)], ['$5', '$1,500'])

    def test_count(self):
        self.assertEqual([count(number, 'review') for number in (0, 1, 2)], ['0 reviews', '1 review', '2 reviews'])


class SeedDemoTests(ApiTestCase):
    @override_settings(DEBUG=True)
    def test_seeded_site_works(self):
        call_command('seed_demo', stdout=StringIO())
        self.assertEqual(self.client.get('/api/v1/public-items/').data['count'], 30)
        with self.assertRaisesMessage(CommandError, 'not empty'):
            call_command('seed_demo', stdout=StringIO())

    def test_demo_accounts_are_not_created_in_production(self):
        with self.assertRaisesMessage(CommandError, 'DEBUG'):
            call_command('seed_demo', stdout=StringIO())
