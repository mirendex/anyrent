"""Rental agreement in PDF."""
from django.template.loader import render_to_string
from weasyprint import HTML

from core.text import format_price
from users.phone import format_phone

from .pricing import get_rental_days


def render_agreement(booking):
    html = render_to_string('bookings/agreement.html', {
        'booking': booking,
        'item': booking.item,
        'owner': booking.item.owner,
        'renter': booking.requester,
        'owner_phone': format_phone(booking.item.owner.phone_number),
        'renter_phone': format_phone(booking.requester.phone_number),
        'rental_days': get_rental_days(booking.start_date, booking.end_date),
        'total_price': format_price(booking.total_price),
        'price_per_day': format_price(booking.price_per_day),
        'deposit': format_price(booking.deposit) if booking.deposit else None,
    })
    return HTML(string=html).write_pdf()
