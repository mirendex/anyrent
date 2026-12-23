from unittest.mock import Mock, patch

from django.test import override_settings
from pywebpush import WebPushException

from notifications.services import create_notification
from webpush.models import PushSubscription
from webpush.services import send_push

from .base import ApiTestCase
from .factories import make_user


class NotificationTests(ApiTestCase):
    url = '/api/v1/notifications/'

    def setUp(self):
        super().setUp()
        self.user, stranger = make_user('Anna'), make_user()
        self.first, self.second = (
            create_notification(self.user, 'system', title, 'Text', url='/faq') for title in ('First', 'Second')
        )
        self.foreign = create_notification(stranger, 'system', 'Foreign', 'Text')
        self.login(self.user)

    def unread(self):
        return self.client.get(f'{self.url}unread-count/').data['count']

    def test_list(self):
        response = self.client.get(self.url)
        self.assertEqual([n['title'] for n in response.data['results']], ['Second', 'First'])
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(response.data['results'][0]['data'], {'url': '/faq'})
        self.assertEqual(len(self.client.get(f'{self.url}?limit=1&offset=1').data['results']), 1)

    def test_mark_as_read(self):
        self.client.post(f'{self.url}mark-read/', {'notification_ids': [self.first.pk, self.foreign.pk]}, format='json')
        self.assertEqual(self.unread(), 1)
        self.foreign.refresh_from_db()
        self.assertFalse(self.foreign.is_read)
        self.assertEqual(self.client.get(f'{self.url}?is_read=false').data['count'], 1)
        self.client.post(f'{self.url}mark-read/', {'notification_ids': []}, format='json')
        self.assertEqual(self.unread(), 1)
        self.client.post(f'{self.url}mark-read/', {}, format='json')
        self.assertEqual(self.unread(), 0)

    def test_delete(self):
        self.assertEqual(self.client.delete(f'{self.url}{self.foreign.pk}/').status_code, 404)
        self.assertEqual(self.client.delete(f'{self.url}{self.first.pk}/').status_code, 204)
        self.assertEqual(self.client.delete(f'{self.url}clear_all/').status_code, 204)
        self.assertEqual(self.client.get(self.url).data['count'], 0)

    def test_deleted_users_are_not_notified(self):
        self.assertIsNone(create_notification(make_user(is_active=False), 'system', 'Subject', 'Text'))


class PushTests(ApiTestCase):
    url = '/api/v1/webpush/subscriptions/'
    endpoint = 'https://fcm.googleapis.com/fcm/send/abc'

    def subscribe(self, endpoint=endpoint):
        return self.client.post(self.url, {'endpoint': endpoint, 'p256dh': 'key', 'auth': 'auth', 'browser': 'Chrome'})

    def test_one_browser_belongs_to_one_user(self):
        first, second = make_user(), make_user()
        self.login(first)
        self.assertEqual(self.subscribe().status_code, 201)
        self.login(second)
        self.assertEqual(self.subscribe().status_code, 201)
        self.assertEqual(PushSubscription.objects.get().user, second)

        self.login(first)
        self.client.delete(f'{self.url}delete/', {'endpoint': self.endpoint})
        self.assertTrue(PushSubscription.objects.exists())
        self.login(second)
        self.client.delete(f'{self.url}delete/', {'endpoint': self.endpoint})
        self.assertFalse(PushSubscription.objects.exists())

    def test_only_known_push_services_are_accepted(self):
        self.login(make_user())
        for endpoint in (
            'http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evil-fcm.googleapis.com.example.org/x',
            'https://user@fcm.googleapis.com/x',
        ):
            with self.subTest(endpoint):
                self.assertEqual(self.subscribe(endpoint).status_code, 400)

    @override_settings(WEBPUSH_VAPID_PRIVATE_KEY='key', WEBPUSH_VAPID_ADMIN_EMAIL='mailto:admin@example.com')
    def test_dead_subscriptions_are_removed(self):
        user = make_user()
        PushSubscription.objects.create(user=user, endpoint=self.endpoint, p256dh='key', auth='auth')
        # `requests` responses with an error status are falsy.
        gone = Mock(status_code=410, __bool__=Mock(return_value=False))
        with patch('webpush.services.webpush', side_effect=WebPushException('Gone', response=gone)):
            send_push(user.pk, {'title': 'Subject'})
        self.assertFalse(PushSubscription.objects.exists())

    def test_broken_keys_do_not_stop_the_other_devices(self):
        user = make_user()
        for number in range(2):
            PushSubscription.objects.create(user=user, endpoint=f'{self.endpoint}{number}', p256dh='?', auth='?')
        with patch('webpush.services.webpush', side_effect=ValueError) as webpush, override_settings(
            WEBPUSH_VAPID_PRIVATE_KEY='key', WEBPUSH_VAPID_ADMIN_EMAIL='mailto:admin@example.com',
        ), self.assertLogs('webpush.services'):
            send_push(user.pk, {'title': 'Subject'})
        self.assertEqual(webpush.call_count, 2)

    def test_vapid_key(self):
        self.assertEqual(self.client.get('/api/v1/webpush/vapid_key/').status_code, 503)
        with override_settings(WEBPUSH_VAPID_PUBLIC_KEY='key'):
            self.assertEqual(self.client.get('/api/v1/webpush/vapid_key/').data, {'public_key': 'key'})
