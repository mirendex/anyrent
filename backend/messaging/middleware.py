from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from rest_framework.exceptions import APIException
from rest_framework_simplejwt.authentication import JWTAuthentication


@database_sync_to_async
def get_user(token):
    authentication = JWTAuthentication()
    try:
        # Also rejects blocked and deleted users.
        return authentication.get_user(authentication.get_validated_token(token))
    except APIException:
        return AnonymousUser()


class TokenAuthMiddleware:
    """Browsers cannot set headers on a WebSocket, so the access token comes in the query string."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        token = parse_qs(scope.get('query_string', b'').decode()).get('token')
        user = await get_user(token[0]) if token else AnonymousUser()
        return await self.app({**scope, 'user': user}, receive, send)
