from datetime import timedelta

from django.utils import timezone
from rest_framework_simplejwt.authentication import JWTAuthentication

LAST_SEEN_INTERVAL = timedelta(minutes=5)


class LastSeenJWTAuthentication(JWTAuthentication):
    """JWT authentication that also keeps CustomUser.last_seen fresh, at most once in 5 minutes."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            user = result[0]
            now = timezone.now()
            if user.last_seen is None or now - user.last_seen > LAST_SEEN_INTERVAL:
                type(user).objects.filter(pk=user.pk).update(last_seen=now)
        return result
