"""Helpers for the texts that the server writes itself: notifications, SEO tags, the rental agreement."""

# The frontend formats prices itself, see frontend/src/utils/rentalPrice.ts.
CURRENCY = 'USD'
CURRENCY_SYMBOL = '$'


def format_price(amount):
    """1500 -> '$1,500'."""
    return f'{CURRENCY_SYMBOL}{amount:,}'


def count(number, noun):
    """count(1, 'review') -> '1 review', count(3, 'review') -> '3 reviews'."""
    return f'{number} {noun}' if number == 1 else f'{number} {noun}s'
