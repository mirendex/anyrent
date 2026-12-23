import re

from django.core.exceptions import ValidationError


def normalize_phone(value):
    """Convert an international phone number to the form it is stored in: '+1 (212) 555-0101' -> '12125550101'."""
    digits = re.sub(r'[\s().+-]', '', value)
    # The longest numbers in the world have 15 digits, and no country code starts with a zero.
    if not re.fullmatch(r'[1-9][0-9]{7,14}', digits):
        raise ValidationError('Enter the phone number with the country code, for example +1 212 555 0101.')
    return digits


def format_phone(digits):
    """'12125550101' -> '+1 (212) 555-0101'. Numbers of other countries only get the plus sign."""
    if re.fullmatch(r'1[0-9]{10}', digits):
        return f'+1 ({digits[1:4]}) {digits[4:7]}-{digits[7:]}'
    return f'+{digits}'
