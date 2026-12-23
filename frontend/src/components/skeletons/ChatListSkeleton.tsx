import { Skeleton } from '../ui/Skeleton';

export const ChatListSkeleton = () => (
  <>
    {Array.from({ length: 6 }, (_, index) => (
      <div key={index} className="flex gap-3 p-4 border-b">
        <Skeleton width="3.5rem" height="3.5rem" className="flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton width="65%" height="0.875rem" />
          <Skeleton width="45%" height="0.75rem" />
          <Skeleton width="80%" height="0.875rem" />
        </div>
      </div>
    ))}
  </>
);
