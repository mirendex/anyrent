import { useState } from 'react';
import { Check, Star } from 'lucide-react';
import type { Booking } from '../../types';
import { formatDate, toApiDate } from '../../utils/dates';
import { RatingStars } from '../reviews/RatingStars';
import { ReviewForm } from '../reviews/ReviewForm';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { getBookingActions } from './bookingRules';

interface BookingReviewProps {
  booking: Booking;
  userId: number;
  /** Open the form at once, for links from notifications. */
  isFormOpenInitially: boolean;
}

/** Reviews of both sides after the end of a rental. */
export const BookingReview = ({ booking, userId, isFormOpenInitially }: BookingReviewProps) => {
  const isOwner = booking.owner_id === userId;
  const otherSide = isOwner ? booking.requester_details : booking.owner_details;
  const otherReview = booking.other_review_details;
  const canReview = getBookingActions(booking, userId).canReview && !otherSide.is_deleted;
  const deadline = booking.review_deadline;
  const isReviewPeriodOver = deadline !== null && deadline < toApiDate(new Date());
  const [isFormOpen, setIsFormOpen] = useState(isFormOpenInitially && canReview);

  return (
    <div className="space-y-3">
      {canReview && (
        <Button size="sm" variant="outline" icon={Star} onClick={() => setIsFormOpen(true)}>
          Leave a review
        </Button>
      )}

      {booking.has_my_review && (
        <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg">
          <Check size={16} />
          You left a review
        </div>
      )}
      {!booking.has_my_review && isReviewPeriodOver && (
        <p className="text-sm text-gray-500">The review period has ended.</p>
      )}
      {booking.has_my_review && !otherReview && deadline && !isReviewPeriodOver && (
        <p className="text-sm text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
          It will be published when the other person leaves theirs, or after {formatDate(deadline, 'MMMM d')}.
        </p>
      )}

      {otherReview && (
        <div className="border border-gray-100 rounded-lg p-3 space-y-2">
          <p className="text-xs text-gray-500 font-medium">Review from {otherReview.reviewer_name}:</p>
          <RatingStars rating={otherReview.rating} size={16} />
          {otherReview.comment && <p className="text-sm text-gray-700">{otherReview.comment}</p>}
          <p className="text-xs text-gray-400 text-right">
            {formatDate(otherReview.created_at, 'MMM d, yyyy')}
          </p>
        </div>
      )}

      {isFormOpen && (
        <Modal
          isOpen
          onClose={() => setIsFormOpen(false)}
          title={isOwner ? 'Review the renter' : 'Review the item and its owner'}
        >
          <ReviewForm
            booking={booking}
            revieweeName={otherSide.first_name}
            onClose={() => setIsFormOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
};
