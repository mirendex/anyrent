import { MessageSquare } from 'lucide-react';
import { useReviews } from '../../hooks/useReviews';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Spinner } from '../ui/Spinner';
import { ReviewCard } from './ReviewCard';

/** Published reviews about a user. */
export const ReviewList = ({ userId }: { userId: number }) => {
  const { data: reviews, error } = useReviews(userId);

  if (error) return <ErrorMessage error={error} />;
  if (!reviews) return <Spinner className="min-h-[150px]" />;
  if (reviews.length === 0) {
    return (
      <div className="p-6 text-center text-gray-500">
        <MessageSquare className="mx-auto h-12 w-12 text-gray-300 mb-4" />
        No reviews yet.
      </div>
    );
  }
  return (
    <div className="divide-y divide-gray-100">
      {reviews.map(review => (
        <ReviewCard key={review.id} review={review} />
      ))}
    </div>
  );
};
