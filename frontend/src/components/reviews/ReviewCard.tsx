import { Link } from 'react-router-dom';
import type { Review } from '../../types';
import { formatDate } from '../../utils/dates';
import { UserAvatar } from '../ui/UserAvatar';
import { RatingStars } from './RatingStars';

export const ReviewCard = ({ review }: { review: Review }) => {
  const { reviewer_details: reviewer } = review;
  const avatar = <UserAvatar user={reviewer} size={40} />;
  const profileUrl = `/public-profiles/${reviewer.id}`;

  return (
    <article className="p-4 md:p-5">
      <div className="flex items-start gap-3 mb-3">
        {reviewer.is_deleted ? avatar : <Link to={profileUrl}>{avatar}</Link>}
        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1">
            {reviewer.is_deleted ? (
              <span className="font-semibold text-gray-500 italic text-sm">{reviewer.first_name}</span>
            ) : (
              <Link
                to={profileUrl}
                className="font-semibold text-content-main hover:text-purple-main transition-colors text-sm"
              >
                {reviewer.first_name}
              </Link>
            )}
            <span className="text-xs text-gray-500">{formatDate(review.created_at, 'MMMM d, yyyy')}</span>
          </div>
          <RatingStars rating={review.rating} size={14} />
        </div>
      </div>

      <p className="text-gray-700 text-sm whitespace-pre-line">{review.comment}</p>

      {review.item_id && (
        <p className="mt-3 text-sm truncate">
          <span className="text-gray-500 text-xs">Item:</span>{' '}
          <Link
            to={`/product/${review.item_id}`}
            className="font-medium text-gray-600 hover:text-purple-main transition-colors"
          >
            {review.item_name}
          </Link>
        </p>
      )}
    </article>
  );
};
