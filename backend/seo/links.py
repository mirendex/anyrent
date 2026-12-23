from django.conf import settings
from django.utils.encoding import iri_to_uri


def absolute_url(path):
    """Does not use the Host header: the pages are cached, so a request with a fake host could spoil them for others."""
    return iri_to_uri(f'{settings.SITE_URL}{path}')
