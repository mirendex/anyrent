import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useCurrentUser } from '../../stores/authStore';
import { NotificationBadge } from '../notifications/NotificationBadge';
import { CitySelector } from './CitySelector';
import { HomeLink } from './HomeLink';
import { SearchBar } from './SearchBar';

/** Other pages have headers of their own on phones, usually with a "back" button. */
const PATHS_WITH_HEADER = ['/', '/catalog', '/search', '/rent-out', '/about', '/faq', '/support'];

export const MobileHeader = () => {
  const user = useCurrentUser();
  const { pathname } = useLocation();
  if (!PATHS_WITH_HEADER.includes(pathname)) return null;

  return (
    <>
      <div className="flex items-center justify-between px-4 pt-3 pb-2 bg-white">
        <HomeLink className="text-lg font-bold text-purple-main">AnyRent</HomeLink>
        <div className="flex items-center gap-4">
          <CitySelector />
          {user && <NotificationBadge />}
        </div>
      </div>
      {pathname !== '/rent-out' && (
        <div className="sticky top-0 z-40 flex items-center gap-3 bg-white px-4 py-2 rounded-b-[30px]">
          <Link
            to="/categories"
            className="flex items-center justify-center px-4 h-[46px] rounded-full border-2 border-gray-300 hover:border-purple-light transition-colors duration-200 flex-shrink-0"
            aria-label="Categories"
          >
            <Menu className="w-5 h-5 text-gray-600" />
          </Link>
          <SearchBar />
        </div>
      )}
    </>
  );
};
