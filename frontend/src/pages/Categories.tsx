import { ArrowLeft, ChevronRight } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { ErrorState } from '../components/ui/ErrorState';
import { Spinner } from '../components/ui/Spinner';
import { useCategories, useSubcategories } from '../hooks/useCatalogOptions';
import { useCatalogUrl } from '../hooks/useCatalogUrl';
import { useGoBack } from '../hooks/useGoBack';
import { useIsMobile } from '../hooks/useMediaQuery';
import { usePageMeta } from '../hooks/usePageMeta';
import type { Category, Subcategory } from '../types';
import { itemPlaceholder } from '../utils/images';

const MAX_SUBCATEGORIES = 6;

const CategoryCard = ({ category, subcategories }: { category: Category; subcategories: Subcategory[] }) => {
  const getCatalogUrl = useCatalogUrl();
  return (
    <section className="bg-white rounded-[30px] p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <img
            src={category.thumbnail_url ?? itemPlaceholder}
            alt=""
            className="w-6 h-6 rounded-full bg-gray-100 object-cover"
          />
          {category.name}
        </h2>
        <Link
          to={getCatalogUrl({ category: category.id })}
          className="text-sm text-purple-main hover:text-purple-dark transition-colors flex-shrink-0"
        >
          All <ChevronRight className="w-4 h-4 inline" />
        </Link>
      </div>

      {subcategories.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-4">
          {subcategories.slice(0, MAX_SUBCATEGORIES).map(({ id, name, medium_url }) => (
            <Link
              key={id}
              to={getCatalogUrl({ category: category.id, subcategory: id })}
              className="aspect-[3/4] flex flex-col rounded-2xl overflow-hidden bg-gray-50"
            >
              <img
                src={medium_url ?? itemPlaceholder}
                alt=""
                loading="lazy"
                className="w-full h-4/5 object-cover bg-gray-200"
              />
              <span className="h-1/5 flex items-center justify-center p-0.5 text-[11px] leading-tight font-medium text-center">
                <span className="line-clamp-2 max-w-full break-words">{name}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
};

/** Wide screens have a menu with the categories in the header instead of this page. */
const Categories = () => {
  usePageMeta({
    title: 'All categories | AnyRent',
    description: 'Everything you can rent on AnyRent, by category.',
  });
  const goBack = useGoBack('/');
  const isMobile = useIsMobile();
  const categories = useCategories();
  const subcategories = useSubcategories();

  if (!isMobile) return <Navigate to="/" replace />;

  const error = categories.error ?? subcategories.error;
  if (error) return <ErrorState title="The categories couldn't be loaded" error={error} />;

  return (
    <div className="pb-24">
      <div className="flex items-center gap-2 px-4 py-3 my-2">
        <button
          type="button"
          onClick={goBack}
          className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold">Categories</h1>
      </div>

      {categories.data && subcategories.data ? (
        <div className="space-y-6">
          {categories.data.map(category => (
            <CategoryCard
              key={category.id}
              category={category}
              subcategories={subcategories.data.filter(subcategory => subcategory.category === category.id)}
            />
          ))}
        </div>
      ) : (
        <Spinner />
      )}
    </div>
  );
};

export default Categories;
