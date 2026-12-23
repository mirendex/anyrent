import { addDays } from 'date-fns';
import { describe, expect, it } from 'vitest';
import type { Booking } from '../../types';
import { toApiDate } from '../../utils/dates';
import { getBookingActions, getBookingTab } from './bookingRules';

const OWNER = 1;
const RENTER = 2;
const day = (offset: number) => toApiDate(addDays(new Date(), offset));

const makeBooking = (data: Partial<Booking>) =>
  ({
    owner_id: OWNER,
    requester: RENTER,
    status: 'pending',
    start_date: day(1),
    end_date: day(3),
    has_my_review: false,
    review_deadline: day(14),
    ...data,
  }) as Booking;

const getAllowed = (booking: Booking, userId: number) =>
  Object.entries(getBookingActions(booking, userId))
    .filter(([, isAllowed]) => isAllowed)
    .map(([action]) => action);

describe('actions', () => {
  it('request: the owner answers, the renter can cancel', () => {
    expect(getAllowed(makeBooking({}), OWNER)).toEqual(['canAnswer']);
    expect(getAllowed(makeBooking({}), RENTER)).toEqual(['canCancel']);
  });

  it('approved booking cannot be cancelled after it has started', () => {
    const future = makeBooking({ status: 'approved' });
    const last = makeBooking({ status: 'approved', start_date: day(-2), end_date: day(0) });
    expect(getAllowed(future, RENTER)).toEqual(['canCancel', 'canDownloadAgreement']);
    expect(getAllowed(last, RENTER)).toEqual(['canDownloadAgreement']);
    expect(getAllowed(last, OWNER)).toEqual(['canConfirmReturn', 'canDownloadAgreement']);
  });

  it('the return can be confirmed from the first day', () => {
    const today = makeBooking({ status: 'approved', start_date: day(0), end_date: day(3) });
    expect(getAllowed(today, OWNER)).toContain('canConfirmReturn');
    expect(getAllowed(makeBooking({ status: 'approved' }), OWNER)).not.toContain('canConfirmReturn');
  });

  it('review: once and before the deadline', () => {
    expect(getAllowed(makeBooking({ status: 'completed' }), RENTER)).toContain('canReview');
    for (const data of [{ has_my_review: true }, { review_deadline: day(-1) }]) {
      expect(getAllowed(makeBooking({ status: 'completed', ...data }), RENTER)).not.toContain('canReview');
    }
  });
});

it('tabs', () => {
  expect(getBookingTab(makeBooking({}))).toBe('requests');
  expect(getBookingTab(makeBooking({ status: 'approved' }))).toBe('upcoming');
  expect(getBookingTab(makeBooking({ status: 'approved', start_date: day(0) }))).toBe('active');
  expect(getBookingTab(makeBooking({ status: 'expired' }))).toBe('archive');
});
