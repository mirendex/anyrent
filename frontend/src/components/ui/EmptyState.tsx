import type { ReactNode } from 'react';
import { PackageX, type LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  message?: ReactNode;
  /** Buttons under the text. */
  children?: ReactNode;
}

export const EmptyState = ({ icon: Icon = PackageX, title, message, children }: EmptyStateProps) => (
  <div className="text-center py-16 px-4 bg-gray-50 rounded-xl border border-gray-100 flex flex-col items-center">
    <Icon className="h-16 w-16 text-gray-300 mb-4" />
    <h3 className="text-xl font-semibold text-gray-700 mb-2">{title}</h3>
    {message && <p className="text-gray-600 max-w-md">{message}</p>}
    {children && <div className="mt-6 flex flex-col sm:flex-row gap-3">{children}</div>}
  </div>
);
