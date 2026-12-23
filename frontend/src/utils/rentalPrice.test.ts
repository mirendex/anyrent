import { expect, it } from 'vitest';
import { calculateRentalPrice, getRentalDays } from './rentalPrice';

const item = { price_per_day: 100, price_per_week: 500, price_per_month: 1500 };

it('counts the first and the last day', () => {
  expect(getRentalDays({ start: new Date(2027, 1, 27), end: new Date(2027, 2, 1) })).toBe(3);
});

it.each([
  [4, 400],
  [7, 500],
  [9, 500 + 2 * 71],
  [30, 1500],
  [65, 2 * 1500 + 5 * 50],
])('%d days cost %d', (days, total) => {
  expect(calculateRentalPrice(item, days).total).toBe(total);
});

it('never makes a longer rental cheaper than a shorter one', () => {
  const discounted = { price_per_day: 20, price_per_week: 100, price_per_month: 285 };
  expect(calculateRentalPrice(discounted, 6)).toEqual({ total: 100, perDay: 17 });
  const totals = Array.from({ length: 90 }, (_, index) => calculateRentalPrice(discounted, index + 1).total);
  expect(totals).toEqual([...totals].sort((a, b) => a - b));
});

it('uses the daily price when there are no discounts', () => {
  const total = calculateRentalPrice({ ...item, price_per_week: null, price_per_month: null }, 40).total;
  expect(total).toBe(4000);
});
