import { Skeleton } from '../ui/Skeleton';

export const ListingCardSkeleton = () => (
  <div className="flex gap-4 p-4 border border-gray-200 rounded-[30px]">
    <div className="w-24 h-24 md:w-36 md:h-36 flex-shrink-0">
      <Skeleton height="100%" borderRadius="0.75rem" />
    </div>
    <div className="flex-1 space-y-3">
      <Skeleton width="80%" />
      <div className="flex justify-between">
        <Skeleton width="30%" />
        <Skeleton width="25%" height="1.25rem" borderRadius="9999px" />
      </div>
      <Skeleton width="25%" height="0.75rem" />
    </div>
  </div>
);
