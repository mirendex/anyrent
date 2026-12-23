from rest_framework.throttling import SimpleRateThrottle


class IpThrottle(SimpleRateThrottle):
    """Unlike AnonRateThrottle, it also counts requests of signed-in users."""

    def get_cache_key(self, request, view):
        return self.cache_format % {'scope': self.scope, 'ident': self.get_ident(request)}


class RegistrationThrottle(IpThrottle):
    scope = 'registration'


class PasswordResetRequestThrottle(IpThrottle):
    scope = 'password_reset_request'


class PasswordResetVerifyThrottle(IpThrottle):
    scope = 'password_reset_verify'


class LoginThrottle(IpThrottle):
    scope = 'login'


class TokenRefreshThrottle(IpThrottle):
    """Has its own limit, so visitors with the same IP address cannot sign each other out by just browsing."""

    scope = 'token_refresh'
