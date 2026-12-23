import ipaddress
import logging

import requests

from .models import City

logger = logging.getLogger(__name__)

GEOIP_URL = 'https://ipapi.co/{ip}/json/'


def get_city_by_ip(ip):
    """Detect the visitor's city with ipapi.co. Returns None when it is unknown."""
    try:
        if not ipaddress.ip_address(ip).is_global:
            return None
    except ValueError:
        return None

    try:
        response = requests.get(GEOIP_URL.format(ip=ip), timeout=5)
        response.raise_for_status()
        data = response.json()
    except requests.RequestException as error:
        logger.error('GeoIP request failed: %s', error)
        return None

    # When the limit of free requests is reached, the answer has only an error in it.
    city_name = data.get('city')
    return City.objects.filter(name__iexact=city_name, country=data.get('country_name')).first() if city_name else None
