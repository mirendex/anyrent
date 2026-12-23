import { Skeleton } from '../ui/Skeleton';

export const ProductCardSkeleton = () => (
  <div className="bg-white rounded-2xl overflow-hidden shadow">
    <Skeleton height="auto" borderRadius="0" className="aspect-[6/7]" />
    <div className="p-2.5 space-y-1.5">
      <Skeleton width="70%" height="1.25rem" />
      <Skeleton width="40%" height="1.25rem" />
      <Skeleton width="50%" />
    </div>
  </div>
);
