import { startOfToday } from 'date-fns';
import { z } from 'zod';
import type { Item } from '../../types';
import { fromApiRange, toApiRange, type DateRange } from '../../utils/dates';
import { MAX_PHOTOS } from '../../utils/images';

/** A photo that is already on the server or a file that will be uploaded with the form. */
export type Photo = { id: number; url: string | null } | { id: string; file: File };

/** Names of the fields match the API, so the errors of the server can be shown next to them. */
export const listingSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a title').max(100, 'Up to 100 characters'),
    description: z.string().trim().min(1, 'Enter a description').max(5000, 'Up to 5,000 characters'),
    images: z
      .array(z.custom<Photo>())
      .min(1, 'Add at least one photo')
      .max(MAX_PHOTOS, `You can add up to ${MAX_PHOTOS} photos`),
    category: z.string().min(1, 'Choose a category'),
    subcategory: z.string(),
    city_id: z.string().min(1, 'Choose a city'),
    district_id: z.string(),
    price_per_day: z.string().refine(price => Number(price) >= 1, 'The minimum price is $1'),
    price_per_week: z.string(),
    price_per_month: z.string(),
    deposit: z.string(),
    min_rent_duration: z.string().refine(days => days === '' || Number(days) >= 1, 'At least 1 day'),
    // Every rental takes at least two days, see getMinRentalDays.
    max_rent_duration: z.string().refine(days => days === '' || Number(days) >= 2, 'At least 2 days'),
    unavailable_periods: z.array(z.custom<DateRange>()),
  })
  .refine(listing => Number(listing.price_per_week) <= Number(listing.price_per_day) * 7, {
    message: "Can't be more than 7 times the daily price",
    path: ['price_per_week'],
  })
  .refine(listing => Number(listing.price_per_month) <= Number(listing.price_per_day) * 30, {
    message: "Can't be more than 30 times the daily price",
    path: ['price_per_month'],
  })
  .refine(
    ({ min_rent_duration, max_rent_duration }) =>
      max_rent_duration === '' || Number(min_rent_duration) <= Number(max_rent_duration),
    {
      message: "Can't be more than the maximum",
      path: ['min_rent_duration'],
    },
  );

/** Numbers and ids are strings, because an empty field is an empty string. */
export type ListingFormValues = z.infer<typeof listingSchema>;

export const EMPTY_LISTING: ListingFormValues = {
  name: '',
  description: '',
  images: [],
  category: '',
  subcategory: '',
  city_id: '',
  district_id: '',
  price_per_day: '',
  price_per_week: '',
  price_per_month: '',
  deposit: '',
  min_rent_duration: '',
  max_rent_duration: '',
  unavailable_periods: [],
};

/** Days blocked by the owner. Past periods are kept on the server and cannot be changed. */
export const getBlockedRanges = (item: Item): DateRange[] =>
  item.owner_unavailable_periods.map(fromApiRange).filter(({ end }) => end >= startOfToday());

const toFieldValue = (value: number | null | undefined) => String(value ?? '');

export const getItemFormValues = (item: Item): ListingFormValues => ({
  name: item.name,
  description: item.description,
  images: item.images.map(({ id, thumbnail_url }) => ({ id, url: thumbnail_url })),
  category: toFieldValue(item.category),
  subcategory: toFieldValue(item.subcategory),
  city_id: toFieldValue(item.city.id),
  district_id: toFieldValue(item.district?.id),
  price_per_day: toFieldValue(item.price_per_day),
  price_per_week: toFieldValue(item.price_per_week),
  price_per_month: toFieldValue(item.price_per_month),
  deposit: toFieldValue(item.deposit),
  min_rent_duration: toFieldValue(item.min_rent_duration),
  max_rent_duration: toFieldValue(item.max_rent_duration),
  unavailable_periods: getBlockedRanges(item),
});

export const appendBlockedRanges = (form: FormData, ranges: DateRange[]) =>
  form.append('unavailable_periods', JSON.stringify(ranges.map(toApiRange)));

/** Everything except the photos: they are sent in different ways for new and existing listings. */
export function toListingFormData(values: ListingFormValues): FormData {
  const form = new FormData();
  Object.entries(values).forEach(([field, value]) => {
    // Empty strings are sent too, that is how a field is cleared.
    if (typeof value === 'string') form.append(field, value);
  });
  form.set('min_rent_duration', values.min_rent_duration || '1');
  appendBlockedRanges(form, values.unavailable_periods);
  return form;
}
