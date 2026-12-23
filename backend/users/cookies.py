from django.conf import settings
from rest_framework_simplejwt.settings import api_settings


def set_refresh_cookie(response, token):
    """The refresh token lives only in an HttpOnly cookie, scripts never see it."""
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        token,
        max_age=api_settings.REFRESH_TOKEN_LIFETIME,
        secure=not settings.DEBUG,
        httponly=True,
        samesite='Lax',
    )


def delete_refresh_cookie(response):
    response.delete_cookie(settings.REFRESH_COOKIE_NAME, samesite='Lax')
