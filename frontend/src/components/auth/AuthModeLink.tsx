import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

/** Switches between login and registration, keeping the page to return to afterwards. */
export const AuthModeLink = ({ to, children }: { to: string; children: ReactNode }) => {
  const { state } = useLocation();
  return (
    <div className="mt-6 text-center">
      <div className="flex items-center gap-4 text-sm text-gray-500 before:h-px before:flex-1 before:bg-gray-200 after:h-px after:flex-1 after:bg-gray-200">
        or
      </div>
      <Link
        to={to}
        state={state}
        replace
        className="inline-block mt-6 text-purple-main hover:text-purple-dark transition-colors font-medium"
      >
        {children}
      </Link>
    </div>
  );
};
