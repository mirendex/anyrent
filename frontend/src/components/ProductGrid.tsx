import type { Item } from '../types';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from './skeletons/ProductCardSkeleton';

interface ProductGridProps {
  /** Undefined while the list is loading. */
  items: Item[] | undefined;
  skeletonCount?: number;
  /** Number of columns on wide screens, by default as many as fit into the container. */
  columns?: string;
}

const AUTO_COLUMNS =
  'sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]';

/** Two cards in a row on phones, more on wider screens. */
export const ProductGrid = ({ items, skeletonCount = 12, columns = AUTO_COLUMNS }: ProductGridProps) => (
  <div className={`grid grid-cols-2 gap-4 ${columns}`}>
    {items
      ? items.map(item => <ProductCard key={item.id} item={item} />)
      : Array.from({ length: skeletonCount }, (_, index) => <ProductCardSkeleton key={index} />)}
  </div>
);
