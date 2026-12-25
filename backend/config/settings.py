import os
from datetime import timedelta
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Variables that are already set (e.g. by docker compose) win over the .env file.
load_dotenv(BASE_DIR / '.env', override=False)


def env_bool(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in ('1', 'true', 't', 'yes')


def env_list(name, default=''):
    return [value.strip() for value in os.getenv(name, default).split(',') if value.strip()]


SECRET_KEY = os.getenv('SECRET_KEY')
if not SECRET_KEY:
    raise ImproperlyConfigured("SECRET_KEY isn't set")

DEBUG = env_bool('DEBUG')
ALLOWED_HOSTS = env_list('ALLOWED_HOSTS', '127.0.0.1,localhost')
# Public address of the site, used in the SEO tags and in the sitemap.
SITE_URL = os.getenv('SITE_URL', 'http://localhost:8000').rstrip('/')
ADMIN_PATH = os.getenv('ADMIN_PATH', 'admin').strip('/')

INSTALLED_APPS = [
    'daphne',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'whitenoise.runserver_nostatic',
    'django.contrib.staticfiles',
    'django.contrib.postgres',
    'django.contrib.sitemaps',
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'django_filters',
    'channels',
    'axes',
    'imagekit',
    'core',
    'users',
    'items',
    'moderation',
    'bookings',
    'messaging',
    'reviews',
    'wishlist',
    'notifications',
    'faq',
    'webpush',
    'seo',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.middleware.gzip.GZipMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'axes.middleware.AxesMiddleware',
]

ROOT_URLCONF = 'config.urls'
ASGI_APPLICATION = 'config.asgi.application'

# Directory with the built SPA: seo.views serves its index.html with SEO tags injected.
FRONTEND_BUILD_DIR = Path(os.getenv('FRONTEND_BUILD_DIR', BASE_DIR / 'frontend_build'))

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

DATABASES = {
    # Under ASGI requests run in different threads, so persistent connections would pile up unused.
    'default': dj_database_url.config(conn_max_age=0),
}
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Without REDIS_URL everything lives in process memory, which is enough for local development.
REDIS_URL = os.getenv('REDIS_URL')
if REDIS_URL:
    CACHES = {
        'default': {
            'BACKEND': 'django_redis.cache.RedisCache',
            'LOCATION': REDIS_URL,
            'OPTIONS': {'CLIENT_CLASS': 'django_redis.client.DefaultClient'},
        },
    }
    CHANNEL_LAYERS = {
        'default': {
            'BACKEND': 'channels_redis.core.RedisChannelLayer',
            # Channels waits for a message for 5 seconds at a time. The default timeout of redis-py is also 5 seconds,
            # so without a longer one every silent WebSocket would be closed.
            'CONFIG': {'hosts': [{'address': REDIS_URL, 'socket_timeout': 15}]},
        },
    }
elif DEBUG:
    CACHES = {'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}}
    CHANNEL_LAYERS = {'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}}
else:
    raise ImproperlyConfigured('REDIS_URL is required when DEBUG is off')

AUTH_USER_MODEL = 'users.CustomUser'

AUTHENTICATION_BACKENDS = [
    'axes.backends.AxesBackend',
    'django.contrib.auth.backends.ModelBackend',
]

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
# Decides when a rental day starts. The database stores UTC anyway.
TIME_ZONE = os.getenv('TIME_ZONE', 'America/New_York')
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {
        'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage' if DEBUG
        else 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

# Number of trusted reverse proxies: the client IP is taken from X-Forwarded-For accordingly.
NUM_PROXIES = int(os.getenv('NUM_PROXIES', '1'))

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'users.authentication.LastSeenJWTAuthentication',
    ],
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
        *(['rest_framework.renderers.BrowsableAPIRenderer'] if DEBUG else []),
    ],
    'DEFAULT_FILTER_BACKENDS': ['django_filters.rest_framework.DjangoFilterBackend'],
    # Views are private by default, public endpoints opt in with AllowAny.
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated'],
    'EXCEPTION_HANDLER': 'core.exceptions.exception_handler',
    'NUM_PROXIES': NUM_PROXIES,
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '300/hour',
        'user': '1000/hour',
        'registration': '20/hour',
        'password_reset_request': '5/hour',
        'password_reset_verify': '15/hour',
        'login': '60/hour',
        'token_refresh': '600/hour',
        'publish': '60/hour',
    },
}

REFRESH_COOKIE_NAME = 'refresh'
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=10),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=30),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
}

SESSION_COOKIE_AGE = 60 * 60

if not DEBUG:
    CSRF_TRUSTED_ORIGINS = [f'https://{host}' for host in ALLOWED_HOSTS]
    CSRF_COOKIE_SECURE = True
    SESSION_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

AXES_FAILURE_LIMIT = 5
AXES_COOLOFF_TIME = timedelta(minutes=15)
AXES_USERNAME_FORM_FIELD = 'phone_number'
AXES_LOCKOUT_PARAMETERS = [['ip_address', 'username']]
AXES_CLIENT_IP_CALLABLE = 'core.client_ip.get_client_ip'
AXES_ENABLE_ACCESS_FAILURE_LOG = True
AXES_RESET_ON_SUCCESS = True

# Id of the staff account that answers in the support chat.
SUPPORT_USER_ID = int(os.getenv('SUPPORT_USER_ID') or 0) or None

# Verification codes are sent through Telegram Gateway first, then by SMS.
TELEGRAM_GATEWAY_API_TOKEN = os.getenv('TELEGRAM_GATEWAY_API_TOKEN')
TELEGRAM_GATEWAY_BASE_URL = 'https://gatewayapi.telegram.org/'
TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID')
TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN')
# The number that the messages are sent from, for example +12125550100.
TWILIO_FROM = os.getenv('TWILIO_FROM')

# AI check of listings before publication. Without a key every listing waits for a person in the admin.
ANTHROPIC_API_KEY = os.getenv('ANTHROPIC_API_KEY')
LISTING_CHECK_MODEL = os.getenv('LISTING_CHECK_MODEL') or 'claude-haiku-5-5'
LISTING_CHECK_EFFORT = os.getenv('LISTING_CHECK_EFFORT') or 'medium'

WEBPUSH_VAPID_PUBLIC_KEY = os.getenv('VAPID_PUBLIC_KEY')
WEBPUSH_VAPID_PRIVATE_KEY = os.getenv('VAPID_PRIVATE_KEY')
WEBPUSH_VAPID_ADMIN_EMAIL = os.getenv('WEBPUSH_VAPID_ADMIN_EMAIL')

# WeasyPrint reports every rendering step at the INFO level.
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'default': {'format': '{levelname} {asctime} {name} {message}', 'style': '{'},
    },
    'handlers': {
        'console': {'class': 'logging.StreamHandler', 'formatter': 'default'},
    },
    'loggers': {'weasyprint': {'level': 'WARNING'}},
    'root': {'handlers': ['console'], 'level': os.getenv('LOG_LEVEL', 'INFO')},
}
