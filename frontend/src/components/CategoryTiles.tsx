import { useState, type UIEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCategories } from '../hooks/useCatalogOptions';
import { useCatalogUrl } from '../hooks/useCatalogUrl';
import { CatalogPage } from '../pages';
import { itemPlaceholder } from '../utils/images';
import { ErrorMessage } from './ui/ErrorMessage';
import { Skeleton } from './ui/Skeleton';

const SKELETONS_COUNT = 6;
const TILE = 'w-[42%] flex-none snap-start md:w-auto';

/** Categories with pictures: a grid on wide screens, a list that scrolls sideways on phones. */
export const CategoryTiles = () => {
  const { data: categories, error } = useCategories();
  const getCatalogUrl = useCatalogUrl();
  /** From 0, the beginning of the list, to 1, its end. */
  const [progress, setProgress] = useState(0);

  const handleScroll = ({ currentTarget }: UIEvent<HTMLDivElement>) => {
    const { scrollLeft, scrollWidth, clientWidth } = currentTarget;
    setProgress(Math.min(1, scrollLeft / Math.max(1, scrollWidth - clientWidth)));
  };

  return (
    <section>
      <h2 className="mb-4 text-xl font-bold md:mb-6 md:text-2xl">Categories</h2>
      <ErrorMessage error={error} />
      {categories?.length === 0 && (
        <p className="py-4 text-center text-sm text-gray-500">There are no categories yet.</p>
      )}

      <div
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scrollbar-hide md:grid md:grid-cols-3 md:gap-4 lg:grid-cols-6"
      >
        {!categories &&
          !error &&
          Array.from({ length: SKELETONS_COUNT }, (_, index) => (
            <div key={index} className={TILE}>
              <Skeleton height="auto" borderRadius="1rem" className="aspect-square" />
            </div>
          ))}
        {categories?.map(category => (
          <Link
            key={category.id}
            to={getCatalogUrl({ category: category.id })}
            onMouseEnter={CatalogPage.preload}
            className={`${TILE} group`}
          >
            <span className="block aspect-square overflow-hidden rounded-2xl bg-gray-100">
              <img
                src={category.medium_url ?? itemPlaceholder}
                alt=""
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </span>
            <span className="mt-2 block text-sm font-medium transition-colors group-hover:text-purple-main md:text-base">
              {category.name}
            </span>
          </Link>
        ))}
      </div>

      {!!categories?.length && (
        <div className="relative mx-auto mt-4 h-1 w-24 overflow-hidden rounded-full bg-gray-200 md:hidden">
          <div
            className="absolute top-0 h-full w-2/5 rounded-full bg-purple-main"
            style={{ left: `${progress * 60}%` }}
          />
        </div>
      )}
    </section>
  );
};
