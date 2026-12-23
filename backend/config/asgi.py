import os

from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
# Loads the applications, so it has to be called before the imports of the consumers and models.
http_application = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter  # noqa: E402
from channels.security.websocket import AllowedHostsOriginValidator  # noqa: E402

from messaging.middleware import TokenAuthMiddleware  # noqa: E402
from messaging.routing import websocket_urlpatterns as chat_urls  # noqa: E402
from notifications.routing import websocket_urlpatterns as notification_urls  # noqa: E402

websocket_application = AllowedHostsOriginValidator(
    TokenAuthMiddleware(URLRouter(chat_urls + notification_urls)),
)

application = ProtocolTypeRouter({
    'http': http_application,
    'websocket': websocket_application,
})
