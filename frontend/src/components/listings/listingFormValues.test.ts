import { describe, expect, it } from 'vitest';
import { EMPTY_LISTING, listingSchema, toListingFormData } from './listingFormValues';

const listing = {
  ...EMPTY_LISTING,
  name: 'Tent',
  description: 'Sleeps three',
  images: [{ id: 1, url: null }],
  category: '1',
  city_id: '1',
  price_per_day: '400',
};

const getInvalidFields = (values: Partial<typeof listing>) =>
  listingSchema.safeParse({ ...listing, ...values }).error?.issues.map(({ path }) => path[0]) ?? [];

describe('validation', () => {
  it('accepts a listing with only the required fields', () => {
    expect(getInvalidFields({})).toEqual([]);
  });

  it.each([
    ['name', { name: '  ' }],
    ['images', { images: [] }],
    ['price_per_day', { price_per_day: '0' }],
    ['price_per_week', { price_per_week: '2801' }],
    ['price_per_month', { price_per_month: '12001' }],
    ['max_rent_duration', { max_rent_duration: '1' }],
    ['min_rent_duration', { min_rent_duration: '5', max_rent_duration: '3' }],
  ])('rejects a wrong %s', (field, values) => {
    expect(getInvalidFields(values)).toEqual([field]);
  });
});

it('form data has cleared fields and local dates', () => {
  const form = toListingFormData({
    ...listing,
    unavailable_periods: [{ start: new Date(2027, 0, 1), end: new Date(2027, 0, 2) }],
  });
  expect(form.get('deposit')).toBe('');
  expect(form.get('unavailable_periods')).toBe('[{"start_date":"2027-01-01","end_date":"2027-01-02"}]');
  expect(form.has('images')).toBe(false);
});
