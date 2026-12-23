import { usePublicItems } from '../../hooks/useItems';
import type { Item } from '../../types';
import { ProductGrid } from '../ProductGrid';
import { Card } from '../ui/Card';

/** The most popular listings of the same kind in the same city. */
export const SimilarProducts = ({ item }: { item: Item }) => {
  const { subcategory, category } = item;
  const { data } = usePublicItems(
    {
      city: item.city.id,
      ...(subcategory ? { subcategory } : { category: category ?? undefined }),
      exclude_id: item.id,
      ordering: '-views',
      limit: 4,
    },
    { enabled: !!(subcategory ?? category) },
  );

  if (!data?.results.length) return null;
  return (
    <Card className="p-6 mt-4 md:mt-8">
      <h2 className="text-xl font-semibold mb-6">Similar items</h2>
      <ProductGrid items={data.results} />
    </Card>
  );
};
