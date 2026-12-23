import { useState, type ReactNode } from 'react';
import { Filter } from 'lucide-react';
import type { ItemSearch } from '../../hooks/useItemSearch';
import { FilterControls } from '../filters/FilterControls';
import { Pagination } from '../Pagination';
import { ProductGrid } from '../ProductGrid';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState } from '../ui/ErrorState';
import { Modal } from '../ui/Modal';

interface ItemSearchLayoutProps {
  title: string;
  search: ItemSearch;
  breadcrumbs?: ReactNode;
  /** Shown when nothing is found and no filters are set. */
  emptyState: ReactNode;
}

/** The common part of the catalog and the search page: filters, the list of items and its pages. */
export const ItemSearchLayout = ({ title, search, breadcrumbs, emptyState }: ItemSearchLayoutProps) => {
  const {
    filters,
    setFilters,
    resetFilters,
    hasActiveFilters,
    items,
    totalPages,
    isUpdating,
    error,
    refetch,
  } = search;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const closeModal = () => setIsModalOpen(false);

  const renderItems = () => {
    if (error && !items) {
      return <ErrorState title="The listings couldn't be loaded" error={error} onRetry={() => refetch()} />;
    }
    if (items?.length !== 0) {
      return (
        <div className={isUpdating ? 'opacity-70 transition-opacity' : ''}>
          <ProductGrid items={items} />
        </div>
      );
    }
    if (hasActiveFilters) {
      return (
        <EmptyState title="Nothing matches these filters" message="Try to change or clear them.">
          <Button onClick={resetFilters}>Clear filters</Button>
        </EmptyState>
      );
    }
    return emptyState;
  };

  return (
    <div className="page-container pt-6 md:pt-8 pb-24 md:pb-8">
      {breadcrumbs && <div className="hidden md:block py-2 mb-4">{breadcrumbs}</div>}

      <div className="flex gap-6 lg:gap-8">
        <aside className="hidden md:block w-60 lg:w-72 flex-shrink-0">
          <Card>
            <h2 className="font-semibold mb-5 text-lg flex items-center gap-2 text-gray-800">
              <Filter className="h-5 w-5 text-gray-400" />
              Filters
            </h2>
            <FilterControls filters={filters} onChange={setFilters} />
          </Card>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h1 className="text-xl md:text-2xl font-bold min-w-0 break-words">{title}</h1>
            <Button
              variant="outline"
              size="sm"
              icon={Filter}
              onClick={() => setIsModalOpen(true)}
              className="md:hidden flex-shrink-0"
            >
              Filters
            </Button>
          </div>

          <Card className="p-4 md:p-6">{renderItems()}</Card>

          {totalPages > 1 && (
            <Card className="p-6 mt-6">
              <Pagination
                currentPage={filters.page ?? 1}
                totalPages={totalPages}
                onPageChange={page => setFilters({ page: page > 1 ? page : undefined })}
              />
            </Card>
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={closeModal} title="Filters">
        <FilterControls filters={filters} onChange={setFilters} />
        <div className="mt-6 pt-4 border-t border-gray-100 flex gap-3">
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              resetFilters();
              closeModal();
            }}
          >
            Clear
          </Button>
          <Button fullWidth onClick={closeModal}>
            Apply
          </Button>
        </div>
      </Modal>
    </div>
  );
};
