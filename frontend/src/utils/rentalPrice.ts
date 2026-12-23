import { differenceInCalendarDays } from 'date-fns';
import type { Item } from '../types';
import type { DateRange } from './dates';

/** Both the first and the last day are paid. */
export const getRentalDays = ({ start, end }: DateRange) => differenceInCalendarDays(end, start) + 1;

/** The end must be later than the start, so a rental takes at least two days. */
export const getMinRentalDays = (item: Pick<Item, 'min_rent_duration'>) =>
  Math.max(item.min_rent_duration, 2);

/**
 * Total price and the average price per day, with the weekly and monthly discounts.
 * The rental agreement uses the same formula, see `calculate_price` in backend/bookings/pricing.py.
 */
export function calculateRentalPrice(
  item: Pick<Item, 'price_per_day' | 'price_per_week' | 'price_per_month'>,
  days: number,
): { total: number; perDay: number } {
  const discounts = [
    { period: 30, price: item.price_per_month },
    { period: 7, price: item.price_per_week },
  ];
  let total = days * item.price_per_day;
  const discount = discounts.find(({ period, price }) => price && days >= period);
  if (discount?.price) {
    const { period, price } = discount;
    total = Math.floor(days / period) * price + Math.min((days % period) * Math.round(price / period), price);
  }
  // A longer rental never costs less than a shorter one: six days cost at most as much as a week.
  for (const { period, price } of discounts) {
    if (price && days < period) total = Math.min(total, price);
  }
  return { total, perDay: Math.round(total / days) };
}

/** formatPrice(12000) === '$12,000' */
export const formatPrice = (price: number) => `$${price.toLocaleString('en-US')}`;
