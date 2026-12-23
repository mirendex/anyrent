import type { HTMLAttributes } from 'react';

/** White rounded block. On phones it takes the full width of a page with `px-4` padding. */
export const Card = ({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={`bg-white rounded-[30px] -mx-4 md:mx-0 ${className || 'p-6'}`} {...props} />
);
