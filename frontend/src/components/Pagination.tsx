import { Fragment } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const ARROW =
  'p-2 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Shows the first and the last page and the neighbors of the current one. */
export const Pagination = ({ currentPage, totalPages, onPageChange }: PaginationProps) => {
  const visiblePages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1,
  );

  return (
    <nav className="flex items-center justify-center gap-2" aria-label="Pages">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Previous page"
        className={ARROW}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {visiblePages.map((page, index) => (
        <Fragment key={page}>
          {index > 0 && page - visiblePages[index - 1] > 1 && <span className="py-2 md:px-4">...</span>}
          <button
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={`min-w-[40px] h-10 rounded-lg transition-colors ${
              page === currentPage ? 'bg-purple-main text-white' : 'hover:bg-gray-50 text-gray-700'
            }`}
          >
            {page}
          </button>
        </Fragment>
      ))}

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="Next page"
        className={ARROW}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </nav>
  );
};
