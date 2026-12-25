"""Settings for `manage.py test`: no external services, no noise in the output."""
from .settings import *  # noqa: F403

CACHES = {'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}}
CHANNEL_LAYERS = {'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}}
# The default hasher is slow on purpose, tests create hundreds of users.
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
WHITENOISE_AUTOREFRESH = True
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'null': {'class': 'logging.NullHandler'}},
    'root': {'handlers': ['null']},
}

TELEGRAM_GATEWAY_API_TOKEN = TWILIO_ACCOUNT_SID = None
WEBPUSH_VAPID_PUBLIC_KEY = WEBPUSH_VAPID_PRIVATE_KEY = WEBPUSH_VAPID_ADMIN_EMAIL = None
ANTHROPIC_API_KEY = None
SUPPORT_USER_ID = None
SITE_URL = 'https://anyrent.test'
