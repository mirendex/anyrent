import { Star } from 'lucide-react';

const MAX_RATING = 5;

export const RatingStars = ({ rating, size }: { rating: number; size: number }) => (
  <div className="flex items-center gap-1" role="img" aria-label={`Rating: ${rating} out of ${MAX_RATING}`}>
    {Array.from({ length: MAX_RATING }, (_, index) => (
      <Star
        key={index}
        size={size}
        className={index < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
      />
    ))}
  </div>
);
