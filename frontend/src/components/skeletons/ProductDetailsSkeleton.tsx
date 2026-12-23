import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';

export const ProductDetailsSkeleton = () => (
  <div className="page-container pb-8 md:pt-8" role="status" aria-label="Loading">
    <div className="grid gap-4 md:grid-cols-[1.5fr,1fr] md:gap-8">
      <div className="space-y-4 md:space-y-6">
        <Card className="overflow-hidden md:p-6">
          <Skeleton height="auto" className="aspect-[3/2]" borderRadius="30px" />
        </Card>
        <Card className="space-y-4 p-4 md:p-6">
          <Skeleton width="40%" height="1.25rem" />
          <Skeleton height="4rem" />
        </Card>
      </div>
      <Card className="space-y-6 p-4 md:p-6">
        <Skeleton width="75%" height="1.75rem" />
        <Skeleton width="50%" />
        <Skeleton height="20rem" borderRadius="1rem" />
        <Skeleton height="46px" borderRadius="9999px" />
      </Card>
    </div>
  </div>
);
