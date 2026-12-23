from decimal import ROUND_HALF_UP, Decimal


def get_rental_days(start_date, end_date):
    """Both the first and the last day are paid."""
    return (end_date - start_date).days + 1


def _divide(price, days):
    return int((Decimal(price) / days).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def calculate_price(item, days):
    """Return (total price, average price per day) using weekly and monthly discounts."""
    discounts = [(30, item.price_per_month), (7, item.price_per_week)]
    total = days * item.price_per_day
    for period, price in discounts:
        if price and days >= period:
            total = days // period * price + min(days % period * _divide(price, period), price)
            break
    # A longer rental never costs less than a shorter one: six days cost at most as much as a week.
    total = min([total, *(price for period, price in discounts if price and days < period)])
    return total, _divide(total, days)


def get_price_details(item, start_date, end_date):
    """Terms that are saved with a booking, so later changes of the listing do not affect it."""
    total_price, price_per_day = calculate_price(item, get_rental_days(start_date, end_date))
    return {'total_price': total_price, 'price_per_day': price_per_day, 'deposit': item.deposit}
