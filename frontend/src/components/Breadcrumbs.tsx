import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface Breadcrumb {
  label: string;
  /** Not set for the current page. */
  to?: string;
}

export const Breadcrumbs = ({ items }: { items: Breadcrumb[] }) => (
  <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumbs">
    {items.map(({ label, to }, index) => (
      <Fragment key={to ?? label}>
        {index > 0 && <ChevronRight className="w-4 h-4 text-gray-400" />}
        {to ? (
          <Link to={to} className="text-gray-500 hover:text-purple-main transition-colors">
            {label}
          </Link>
        ) : (
          <span className="text-gray-900 font-medium">{label}</span>
        )}
      </Fragment>
    ))}
  </nav>
);
