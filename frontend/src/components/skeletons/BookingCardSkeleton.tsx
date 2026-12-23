import { Skeleton } from '../ui/Skeleton';

export const BookingCardSkeleton = () => (
  <div className="border border-gray-200 rounded-2xl overflow-hidden">
    <div className="bg-gray-50 px-4 py-3 space-y-2">
      <Skeleton width="9rem" height="1.25rem" borderRadius="9999px" />
      <Skeleton width="10rem" height="0.75rem" />
    </div>
    <div className="flex gap-4 p-4">
      <Skeleton width="7rem" height="7rem" className="flex-shrink-0" />
      <div className="flex-1 space-y-3">
        <Skeleton width="80%" />
        <Skeleton width="40%" height="0.75rem" />
        <Skeleton width="50%" height="1.75rem" />
      </div>
    </div>
  </div>
);
