interface SkeletonProps {
  width?: string;
  height?: string;
  borderRadius?: string;
  className?: string;
}

/** Gray placeholder that is shown while the content is loading. */
export const Skeleton = ({
  width = '100%',
  height = '1rem',
  borderRadius = '0.5rem',
  className = '',
}: SkeletonProps) => (
  <div className={`animate-pulse bg-gray-200 ${className}`} style={{ width, height, borderRadius }} />
);
