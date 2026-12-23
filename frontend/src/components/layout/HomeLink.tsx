import { Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { HomePage } from '../../pages';

/** On the home page the link scrolls it to the top. */
export const HomeLink = ({ className, children }: { className?: string; children: ReactNode }) => {
  const { pathname } = useLocation();
  return (
    <Link
      to="/"
      aria-label="Home page"
      className={className}
      onMouseEnter={HomePage.preload}
      onClick={event => {
        if (pathname === '/') {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }}
    >
      {children}
    </Link>
  );
};
