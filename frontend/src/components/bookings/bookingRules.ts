import type { Booking } from '../../types';
import { toApiDate } from '../../utils/dates';

/** What the user can do with a booking. The server has the same rules in backend/bookings/services.py. */
export function getBookingActions(booking: Booking, userId: number) {
  // Dates in the YYYY-MM-DD format can be compared as strings.
  const today = toApiDate(new Date());
  const isOwner = booking.owner_id === userId;
  const isPending = booking.status === 'pending';
  const isApproved = booking.status === 'approved';
  const isCompleted = booking.status === 'completed';
  return {
    canAnswer: isPending && isOwner,
    canCancel: (isPending && !isOwner) || (isApproved && booking.start_date > today),
    canConfirmReturn: isApproved && isOwner && booking.start_date <= today,
    canDownloadAgreement: isApproved || isCompleted,
    canReview:
      isCompleted &&
      !booking.has_my_review &&
      booking.review_deadline !== null &&
      booking.review_deadline >= today,
  };
}

export type BookingTab = 'requests' | 'upcoming' | 'active' | 'archive';

/** Tab in which the booking is shown. */
export function getBookingTab(booking: Booking): BookingTab {
  switch (booking.status) {
    case 'pending':
      return 'requests';
    case 'approved':
      // An overdue rental stays active until the owner confirms the return.
      return booking.start_date > toApiDate(new Date()) ? 'upcoming' : 'active';
    default:
      return 'archive';
  }
}
