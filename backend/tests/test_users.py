import copy
from datetime import timedelta
from unittest.mock import patch

import requests
from django.conf import settings
from django.contrib.sessions.models import Session
from django.core.exceptions import ValidationError
from django.test import SimpleTestCase, override_settings
from django.utils import timezone

from bookings.models import BookingRequest
from items.models import Item
from notifications.models import Notification
from notifications.services import notify_booking
from users.models import CustomUser
from users.phone import format_phone, normalize_phone
from users.services import REGISTRATION_KEY
from users.verification import SessionCode
from webpush.models import PushSubscription

from .base import ApiTestCase
from .factories import PASSWORD, image_file, make_booking, make_city, make_item, make_user

PHONE = '12125550101'


class NormalizePhoneTests(SimpleTestCase):
    def test_common_notations(self):
        for value in ('+1 (212) 555-0101', '+1 212 555 0101', '1.212.555.0101', PHONE):
            with self.subTest(value):
                self.assertEqual(normalize_phone(value), PHONE)

    def test_format(self):
        self.assertEqual(format_phone(PHONE), '+1 (212) 555-0101')
        self.assertEqual(format_phone('442071838750'), '+442071838750')

    def test_invalid_numbers(self):
        for value in ('', '123', '0212 555 0101', '1234567890123456', '1٢١٢5550101', '1212555010x'):
            with self.subTest(value), self.assertRaises(ValidationError):
                normalize_phone(value)


class CodeMixin:
    """Catches verification codes instead of sending them."""

    def setUp(self):
        super().setUp()
        patcher = patch('users.services.send_code', return_value='sms')
        self.send_code = patcher.start()
        self.addCleanup(patcher.stop)

    @property
    def sent_code(self):
        return self.send_code.call_args.args[1]

    @property
    def wrong_code(self):
        return '000000' if self.sent_code != '000000' else '111111'


class RegistrationTests(CodeMixin, ApiTestCase):
    def register(self, **data):
        return self.client.post('/api/v1/register/', {
            'phone_number': '+1 212 555-0101', 'password': PASSWORD, 'first_name': 'Anna', **data,
        })

    def confirm(self, code):
        return self.client.post('/api/v1/register/confirm/', {'code': code})

    def test_account_is_created_after_confirmation(self):
        response = self.register()
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['sent_via'], 'sms')
        self.assertFalse(CustomUser.objects.exists())

        self.assertEqual(self.confirm(self.sent_code).status_code, 201)
        user = CustomUser.objects.get(phone_number=PHONE)
        self.assertTrue(user.check_password(PASSWORD))
        self.assertEqual(user.profile.first_name, 'Anna')

    def test_password_is_not_stored_in_the_session_as_is(self):
        self.register()
        self.assertNotIn(PASSWORD, str(Session.objects.get().get_decoded()))

    def test_wrong_code(self):
        self.register()
        response = self.confirm(self.wrong_code)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['code'], 'invalid_code')

    def test_code_is_dropped_after_five_wrong_attempts(self):
        self.register()
        for _ in range(5):
            self.confirm(self.wrong_code)
        response = self.confirm(self.sent_code)
        self.assertEqual(response.data['code'], 'registration_required')

    def test_parallel_guesses_do_not_get_extra_attempts(self):
        self.register()
        session = Session.objects.get().get_decoded()
        # Every request has its own copy of the session, as if all of them came at the same moment.
        codes = [SessionCode(copy.deepcopy(session), REGISTRATION_KEY) for _ in range(10)]
        for code in codes[:5]:
            self.assertFalse(code.verify(self.wrong_code))
        self.assertFalse(codes[5].verify(self.sent_code))

    def test_number_of_codes_for_one_phone_is_limited(self):
        for number in range(7):
            # A request that is refused before sending a code does not count.
            response = self.register(password='12345678' if number == 0 else PASSWORD)
        self.assertEqual((response.status_code, response.data['code']), (429, 'too_many_codes'))
        self.assertEqual(self.send_code.call_count, 5)

    def test_code_expires(self):
        self.register()
        later = timezone.now() + timedelta(minutes=11)
        with patch('users.verification.timezone.now', return_value=later):
            response = self.confirm(self.sent_code)
        self.assertEqual(response.data['code'], 'registration_required')

    def test_existing_phone(self):
        make_user(phone_number=PHONE)
        self.assertEqual(self.register().data['code'], 'user_exists')

    def test_weak_password(self):
        self.assertEqual(self.register(password='12345').data['code'], 'weak_password')

    def test_code_was_not_delivered(self):
        self.send_code.return_value = None
        response = self.register()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['code'], 'send_code_failed')


class AuthenticationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user(phone_number=PHONE)

    def sign_in(self, password=PASSWORD, phone=PHONE):
        return self.client.post('/api/v1/token/', {'phone_number': phone, 'password': password})

    def test_login_puts_refresh_token_into_http_only_cookie(self):
        response = self.sign_in()
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['user_id'], self.user.pk)
        self.assertNotIn('refresh', response.data)
        self.assertTrue(response.cookies[settings.REFRESH_COOKIE_NAME]['httponly'])

    def test_wrong_password(self):
        response = self.sign_in('wrong')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data['detail'], 'Wrong phone number or password.')

    def test_lockout_after_five_failures(self):
        for _ in range(5):
            self.sign_in('wrong')
        self.assertEqual(self.sign_in().status_code, 403)

    def test_refresh_rotates_the_cookie(self):
        self.sign_in()
        old_token = self.client.cookies[settings.REFRESH_COOKIE_NAME].value
        response = self.client.post('/api/v1/token/refresh/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertNotEqual(self.client.cookies[settings.REFRESH_COOKIE_NAME].value, old_token)

        self.client.cookies[settings.REFRESH_COOKIE_NAME] = old_token
        self.assertEqual(self.client.post('/api/v1/token/refresh/').status_code, 401)

    def test_refresh_without_cookie(self):
        self.assertEqual(self.client.post('/api/v1/token/refresh/').status_code, 401)

    def test_logout_revokes_the_refresh_token(self):
        self.sign_in()
        token = self.client.cookies[settings.REFRESH_COOKIE_NAME].value
        self.assertEqual(self.client.post('/api/v1/logout/').status_code, 200)
        self.client.cookies[settings.REFRESH_COOKIE_NAME] = token
        self.assertEqual(self.client.post('/api/v1/token/refresh/').status_code, 401)

    def test_last_seen_is_updated_by_authenticated_requests(self):
        access = self.sign_in().data['access']
        self.client.get('/api/v1/userprofiles/me/', HTTP_AUTHORIZATION=f'Bearer {access}')
        self.user.refresh_from_db()
        self.assertIsNotNone(self.user.last_seen)


class PasswordTests(CodeMixin, ApiTestCase):
    new_password = 'An0ther-Passw0rd'

    def setUp(self):
        super().setUp()
        self.user = make_user(phone_number=PHONE)

    def test_change(self):
        self.login(self.user)
        data = {
            'current_password': PASSWORD, 'new_password': self.new_password, 'new_password_confirm': self.new_password,
        }
        self.assertEqual(self.client.post('/api/v1/users/me/change-password/', data).status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(self.new_password))

    def test_change_signs_out_the_other_devices(self):
        other_device = self.client_class()
        PushSubscription.objects.create(user=self.user, endpoint='https://fcm.googleapis.com/x', p256dh='-', auth='-')
        for client in (self.client, other_device):
            client.post('/api/v1/token/', {'phone_number': PHONE, 'password': PASSWORD})
        self.login(self.user)
        self.client.post('/api/v1/users/me/change-password/', {
            'current_password': PASSWORD,
            'new_password': self.new_password,
            'new_password_confirm': self.new_password,
        })
        self.assertEqual(self.client.post('/api/v1/token/refresh/').status_code, 200)
        self.assertEqual(other_device.post('/api/v1/token/refresh/').status_code, 401)
        self.assertFalse(self.user.push_subscriptions.exists())

    def test_change_needs_the_current_password(self):
        self.login(self.user)
        response = self.client.post('/api/v1/users/me/change-password/', {
            'current_password': 'wrong', 'new_password': self.new_password, 'new_password_confirm': self.new_password,
        })
        self.assertEqual(response.status_code, 400)
        self.assertIn('current_password', response.data)

    def test_reset_signs_out_everywhere(self):
        self.client.post('/api/v1/token/', {'phone_number': PHONE, 'password': PASSWORD})
        self.client.post('/api/v1/password/reset/request/', {'phone_number': PHONE})
        code = self.sent_code
        verify = {'phone_number': PHONE, 'code': code}
        self.assertEqual(self.client.post('/api/v1/password/reset/verify/', verify).status_code, 200)

        response = self.client.post('/api/v1/password/reset/set-password/', {
            **verify, 'new_password1': self.new_password, 'new_password2': self.new_password,
        })
        self.assertEqual(response.status_code, 200, response.data)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(self.new_password))
        self.assertEqual(self.client.post('/api/v1/token/refresh/').status_code, 401)

    def test_reset_code_works_only_for_its_phone(self):
        other = make_user()
        self.client.post('/api/v1/password/reset/request/', {'phone_number': PHONE})
        response = self.client.post('/api/v1/password/reset/set-password/', {
            'phone_number': other.phone_number, 'code': self.sent_code,
            'new_password1': self.new_password, 'new_password2': self.new_password,
        })
        self.assertEqual(response.data['code'], 'invalid_code')


class ProfileTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user('Anna')

    def test_update_own_profile(self):
        self.login(self.user)
        response = self.client.patch('/api/v1/userprofiles/me/', {
            'first_name': 'Maria', 'city_id': make_city().pk, 'profile_picture': image_file(),
        }, format='multipart')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['first_name'], 'Maria')
        self.assertEqual(response.data['city']['name'], 'New York')
        self.assertIsNotNone(response.data['avatar_thumbnail_url'])

    def test_replaced_picture_is_removed_from_disk(self):
        self.login(self.user)
        self.client.patch('/api/v1/userprofiles/me/', {'profile_picture': image_file()}, format='multipart')
        self.user.profile.refresh_from_db()
        picture = self.user.profile.profile_picture
        self.assertTrue(picture.storage.exists(picture.name))
        thumbnail = self.user.profile.avatar_thumbnail.name
        self.assertTrue(picture.storage.exists(thumbnail))
        self.client.patch('/api/v1/userprofiles/me/', {'profile_picture': ''}, format='multipart')
        self.assertFalse(picture.storage.exists(picture.name))
        self.assertFalse(picture.storage.exists(thumbnail))

    def test_several_users_without_email(self):
        for user in (self.user, make_user()):
            self.login(user)
            self.assertEqual(self.client.patch('/api/v1/users/me/', {'email': ''}).status_code, 200)

    def test_html_disguised_as_image_is_rejected(self):
        self.login(self.user)
        fake = image_file('page.html')
        response = self.client.patch('/api/v1/userprofiles/me/', {'profile_picture': fake}, format='multipart')
        self.assertEqual(response.status_code, 400)

    def test_public_profile_has_no_contacts(self):
        make_item(self.user)
        make_item(self.user, is_published=False)
        response = self.client.get(f'/api/v1/public-profiles/{self.user.pk}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['active_listings_count'], 1)
        self.assertNotIn(self.user.phone_number, str(response.data))

    def test_own_profile_requires_authentication(self):
        self.assertEqual(self.client.get('/api/v1/userprofiles/me/').status_code, 401)


class LoginLockoutTests(ApiTestCase):
    @override_settings(REST_FRAMEWORK={**settings.REST_FRAMEWORK, 'NUM_PROXIES': 1})
    def test_attacker_does_not_lock_the_account_for_its_owner(self):
        make_user(phone_number=PHONE)

        def login(password, ip):
            return self.client.post(
                '/api/v1/token/', {'phone_number': PHONE, 'password': password}, headers={'x-forwarded-for': ip},
            )

        for _ in range(5):
            login('wrong', '8.8.8.8')
        self.assertEqual(login(PASSWORD, '8.8.8.8').status_code, 403)
        self.assertEqual(login(PASSWORD, '9.9.9.9').status_code, 200)


class AccountDeleteTests(ApiTestCase):
    def test_not_during_a_rental(self):
        owner, renter = make_user(), make_user()
        make_booking(renter, make_item(owner), -1, 3, BookingRequest.Status.APPROVED)
        for user in (owner, renter):
            self.login(user)
            response = self.client.delete('/api/v1/users/me/delete/', {'password': PASSWORD})
            self.assertEqual(response.data['code'], 'active_rental')

    def test_account_is_anonymized(self):
        owner, renter = make_user('Ben'), make_user('Anna')
        booking = make_booking(renter, make_item(owner), status=BookingRequest.Status.APPROVED)
        notify_booking(booking, 'booking_approved', actor=owner)
        self.login(owner)

        response = self.client.delete('/api/v1/users/me/delete/', {'password': 'wrong'})
        self.assertEqual(response.data['code'], 'invalid_password')
        self.assertEqual(self.client.delete('/api/v1/users/me/delete/', {'password': PASSWORD}).status_code, 204)

        owner.refresh_from_db()
        self.assertFalse(owner.is_active)
        self.assertTrue(owner.phone_number.startswith('deleted_'))
        self.assertEqual(owner.profile.first_name, '')
        self.assertFalse(Item.objects.filter(is_published=True).exists())
        booking.refresh_from_db()
        self.assertEqual(booking.status, BookingRequest.Status.CANCELLED)
        self.assertTrue(Notification.objects.filter(recipient=renter, notification_type='booking_cancelled').exists())
        self.assertFalse(Notification.objects.filter(message__contains='Ben').exists())
        self.assertEqual(self.client.get(f'/api/v1/public-profiles/{owner.pk}/').status_code, 404)


@override_settings(DEBUG=False, TELEGRAM_GATEWAY_API_TOKEN='', TWILIO_ACCOUNT_SID='')
class SendCodeTests(SimpleTestCase):
    def test_no_provider_outside_debug(self):
        from users.verification import send_code

        with self.assertLogs('users.verification', 'ERROR') as logs:
            self.assertIsNone(send_code(PHONE, '123456'))
        self.assertNotIn('123456', str(logs.output))

    @override_settings(TWILIO_ACCOUNT_SID='AC1', TWILIO_AUTH_TOKEN='token', TWILIO_FROM='+12125550100')
    def test_sms(self):
        from users.verification import send_code

        with patch('users.verification.requests.post') as post:
            self.assertEqual(send_code(PHONE, '123456'), 'sms')
        self.assertEqual(post.call_args.kwargs['data']['To'], f'+{PHONE}')

        with patch('users.verification.requests.post', side_effect=requests.ConnectionError), \
                self.assertLogs('users.verification', 'ERROR'):
            self.assertIsNone(send_code(PHONE, '123456'))
