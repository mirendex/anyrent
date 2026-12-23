"""One-time codes that confirm a phone number: generation, delivery and storage."""
import hmac
import logging
import secrets
import string
from datetime import timedelta

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone
from django.utils.dateparse import parse_datetime

logger = logging.getLogger(__name__)

CODE_LENGTH = 6
CODE_LIFETIME = timedelta(minutes=10)
MAX_ATTEMPTS = 5


class SessionCode:
    """A code kept in the user's session. It expires with time and after several wrong attempts."""

    def __init__(self, session, key):
        self.session = session
        self.key = key

    def create(self, **payload):
        code = ''.join(secrets.choice(string.digits) for _ in range(CODE_LENGTH))
        attempts_key = f'code-attempts:{secrets.token_hex(16)}'
        # The session cannot count attempts: parallel requests would overwrite each other's changes.
        cache.set(attempts_key, 0, timeout=CODE_LIFETIME.total_seconds())
        self.session[self.key] = {
            'code': code,
            'expires_at': (timezone.now() + CODE_LIFETIME).isoformat(),
            'attempts_key': attempts_key,
            'payload': payload,
        }
        return code

    @property
    def payload(self):
        """Data saved together with the code, None when there is no active code."""
        data = self.session.get(self.key)
        if not data:
            return None
        attempts = cache.get(data['attempts_key'], MAX_ATTEMPTS)
        if timezone.now() > parse_datetime(data['expires_at']) or attempts >= MAX_ATTEMPTS:
            self.clear()
            return None
        return data['payload']

    def verify(self, code):
        if self.payload is None:
            return False
        data = self.session[self.key]
        # Count first, compare later: otherwise parallel requests would get extra attempts.
        if cache.incr(data['attempts_key']) > MAX_ATTEMPTS:
            return False
        if not hmac.compare_digest(code.encode(), data['code'].encode()):
            return False
        cache.decr(data['attempts_key'])
        return True

    def clear(self):
        self.session.pop(self.key, None)


def send_code(phone_number, code):
    """Send a code through Telegram and fall back to SMS. Returns the channel name, None on failure."""
    if settings.TELEGRAM_GATEWAY_API_TOKEN and _send_via_telegram(phone_number, code):
        return 'telegram'
    if settings.TWILIO_ACCOUNT_SID:
        return 'sms' if _send_via_sms(phone_number, code) else None
    if settings.DEBUG and not settings.TELEGRAM_GATEWAY_API_TOKEN:
        # Lets you sign up locally without any provider keys.
        logger.warning('Verification code for +%s: %s', phone_number, code)
        return 'console'
    logger.error('No verification code provider delivered the code')
    return None


def _telegram_request(method, payload):
    try:
        response = requests.post(
            f'{settings.TELEGRAM_GATEWAY_BASE_URL}{method}',
            headers={'Authorization': f'Bearer {settings.TELEGRAM_GATEWAY_API_TOKEN}'},
            json=payload,
            timeout=10,
        )
        response.raise_for_status()
        data = response.json()
    except requests.RequestException as error:
        logger.error('Telegram Gateway request %s failed: %s', method, error)
        return None
    if not data.get('ok'):
        logger.warning('Telegram Gateway rejected %s: %s', method, data.get('error'))
        return None
    return data.get('result')


def _send_via_telegram(phone_number, code):
    phone_number = f'+{phone_number}'
    ability = _telegram_request('checkSendAbility', {'phone_number': phone_number})
    if not ability or 'request_id' not in ability:
        return False
    result = _telegram_request('sendVerificationMessage', {
        'request_id': ability['request_id'],
        'phone_number': phone_number,
        'code': code,
        'ttl': int(CODE_LIFETIME.total_seconds()),
    })
    return result is not None


def _send_via_sms(phone_number, code):
    try:
        response = requests.post(
            f'https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json',
            auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN),
            data={
                'From': settings.TWILIO_FROM,
                'To': f'+{phone_number}',
                'Body': f'Your AnyRent code: {code}',
            },
            timeout=10,
        )
        response.raise_for_status()
    except requests.RequestException as error:
        logger.error('Twilio request failed: %s', error)
        return False
    return True
