import { useState, type FormEvent } from 'react';
import { Star } from 'lucide-react';
import { useCreateReview } from '../../hooks/useReviews';
import type { Booking } from '../../types';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Textarea } from '../ui/Textarea';

const RATING_LABELS = ['Bad', 'Poor', 'Okay', 'Good', 'Excellent'];

interface ReviewFormProps {
  booking: Booking;
  /** Name of the other side of the deal. */
  revieweeName: string;
  onClose: () => void;
}

export const ReviewForm = ({ booking, revieweeName, onClose }: ReviewFormProps) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const createReview = useCreateReview();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    createReview.mutate({ booking: booking.id, rating, comment: comment.trim() });
  };

  if (createReview.isSuccess) {
    return (
      <div className="space-y-5 text-center">
        <p className="font-medium">Thanks for the review!</p>
        <p className="text-sm text-gray-600">
          {createReview.data.status === 'published'
            ? 'You both left reviews, so they are published now.'
            : 'It will be published when the other person leaves theirs, or 14 days after the rental.'}
        </p>
        <Button onClick={onClose}>Got it</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="text-sm text-gray-600 mb-2">
          “{booking.item_details.name}”: how was it with {revieweeName}?
        </p>
        <div className="flex justify-center gap-1 py-2" onMouseLeave={() => setHoveredRating(0)}>
          {RATING_LABELS.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => setRating(index + 1)}
              onMouseEnter={() => setHoveredRating(index + 1)}
              aria-label={`${index + 1} out of ${RATING_LABELS.length}: ${label}`}
              aria-pressed={rating === index + 1}
            >
              <Star
                size={32}
                className={`transition-colors ${
                  index < (hoveredRating || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
        {rating > 0 && <p className="text-center text-sm text-gray-600">{RATING_LABELS[rating - 1]}</p>}
      </div>

      <div>
        <Textarea
          label="Tell others about it"
          placeholder="Write your review here"
          value={comment}
          onChange={event => setComment(event.target.value)}
          maxLength={500}
        />
        <p className="mt-1 text-xs text-gray-500 italic">A good review helps other people decide.</p>
      </div>

      <ErrorMessage error={createReview.error} />

      <div className="flex gap-3">
        <Button variant="outline" fullWidth onClick={onClose} disabled={createReview.isPending}>
          Cancel
        </Button>
        <Button type="submit" fullWidth loading={createReview.isPending} disabled={rating === 0}>
          Submit review
        </Button>
      </div>
    </form>
  );
};
