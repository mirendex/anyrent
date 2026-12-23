import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Image as ImageIcon } from 'lucide-react';
import { useCategories, useSubcategories } from '../../hooks/useCatalogOptions';
import { useCatalogUrl } from '../../hooks/useCatalogUrl';
import { CatalogPage } from '../../pages';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Skeleton } from '../ui/Skeleton';

/** Drop-down menu in the header: categories on the left, subcategories of the chosen one on the right. */
export const CategoryMenu = ({ onClose }: { onClose: () => void }) => {
  const { data: categories, error } = useCategories();
  const { data: subcategories = [] } = useSubcategories();
  const getCatalogUrl = useCatalogUrl();
  const [activeId, setActiveId] = useState<number | null>(null);
  const subcategoriesRef = useRef<HTMLDivElement>(null);

  const activeCategory = categories?.find(({ id }) => id === activeId) ?? categories?.[0];
  const activeSubcategories = subcategories.filter(({ category }) => category === activeCategory?.id);

  return (
    <div className="absolute left-0 top-full mt-2 min-w-[500px] flex max-h-[70vh] bg-white rounded-[30px] border border-gray-200 shadow-lg overflow-hidden animate-slide-down">
      <div className="w-64 flex-shrink-0 border-r border-gray-100 overflow-y-auto py-2 scrollbar-hide">
        <ErrorMessage error={error} />
        {!categories && !error && (
          <div className="px-4 py-2 space-y-3">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} height="2.5rem" />
            ))}
          </div>
        )}
        {categories?.map(category => (
          <div
            key={category.id}
            onMouseEnter={() => {
              setActiveId(category.id);
              CatalogPage.preload();
            }}
            onFocus={() => setActiveId(category.id)}
            className={`flex items-center text-sm text-gray-900 hover:bg-gray-50 transition-colors ${
              activeCategory?.id === category.id ? 'bg-gray-50 font-semibold' : ''
            }`}
          >
            <Link
              to={getCatalogUrl({ category: category.id })}
              onClick={onClose}
              className="flex flex-1 items-center gap-3 px-4 py-3"
            >
              <span className="w-6 h-6 rounded-md bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                {category.thumbnail_url ? (
                  <img src={category.thumbnail_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={16} className="text-gray-400" />
                )}
              </span>
              {category.name}
            </Link>
            {subcategories.some(subcategory => subcategory.category === category.id) && (
              <button
                type="button"
                onClick={() => subcategoriesRef.current?.focus()}
                className="px-4 py-3 text-gray-400"
                aria-label={`Subcategories of ${category.name}`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <div
        ref={subcategoriesRef}
        tabIndex={-1}
        className="flex-1 p-6 overflow-y-auto scrollbar-hide outline-none"
      >
        {activeCategory && (
          <>
            <h3 className="text-base font-semibold mb-4 text-gray-900">{activeCategory.name}</h3>
            {activeSubcategories.length === 0 && <p className="text-sm text-gray-500">No subcategories.</p>}
            {activeSubcategories.map(subcategory => (
              <Link
                key={subcategory.id}
                to={getCatalogUrl({ category: activeCategory.id, subcategory: subcategory.id })}
                onClick={onClose}
                className="block py-2 text-sm text-gray-600 hover:text-purple-main transition-colors"
              >
                {subcategory.name}
              </Link>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
