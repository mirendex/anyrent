from rest_framework.throttling import AnonRateThrottle


def get_client_ip(request):
    """IP address of the visitor. REST framework already knows how to read it behind NUM_PROXIES proxies."""
    return AnonRateThrottle().get_ident(request)
