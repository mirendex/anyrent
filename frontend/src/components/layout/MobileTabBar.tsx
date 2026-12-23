import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Home, MessageSquare, PlusCircle, User } from 'lucide-react';
import { useIndicators } from '../../hooks/useIndicators';
import { CreateListingPage } from '../../pages';
import { isProductPath } from '../../utils/paths';
import { IndicatorDot } from '../ui/IndicatorDot';
import { HomeLink } from './HomeLink';

const TAB = 'flex items-center justify-center';
const getTabClass = (isActive: boolean) => `${TAB} ${isActive ? 'text-purple-main' : 'text-gray-500'}`;

interface TabProps {
  to: string;
  label: string;
  isActive: boolean;
  hasIndicator?: boolean;
  children: ReactNode;
}

const Tab = ({ to, label, isActive, hasIndicator = false, children }: TabProps) => (
  <Link to={to} aria-label={label} className={getTabClass(isActive)}>
    <div className="relative">
      {children}
      {hasIndicator && <IndicatorDot />}
    </div>
  </Link>
);

/** Navigation at the bottom of the screen on phones. */
export const MobileTabBar = () => {
  const { pathname } = useLocation();
  const { hasUnreadMessages, hasPendingRequests } = useIndicators();

  const isFavorites = pathname === '/profile/favorites';
  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 z-50 bg-white border shadow-lg pb-[env(safe-area-inset-bottom)] ${
        isProductPath(pathname) ? '' : 'rounded-t-[30px]'
      }`}
    >
      <div className="grid grid-cols-5 h-14">
        <HomeLink className={getTabClass(pathname === '/')}>
          <Home className="h-6 w-6" />
        </HomeLink>
        <Tab
          to="/messages"
          label="Messages"
          isActive={pathname === '/messages'}
          hasIndicator={hasUnreadMessages}
        >
          <MessageSquare className="h-6 w-6" />
        </Tab>
        <Link
          to="/create"
          aria-label="Create a listing"
          onTouchStart={CreateListingPage.preload}
          className={TAB}
        >
          <span className="bg-purple-main hover:bg-purple-dark rounded-full p-2 transition-colors">
            <PlusCircle className="h-6 w-10 text-white" />
          </span>
        </Link>
        <Tab to="/profile/favorites" label="Favorites" isActive={isFavorites}>
          <Heart className="h-6 w-6" />
        </Tab>
        <Tab
          to="/profile"
          label="Profile"
          isActive={pathname.startsWith('/profile') && !isFavorites}
          hasIndicator={hasPendingRequests}
        >
          <User className="h-6 w-6" />
        </Tab>
      </div>
    </nav>
  );
};
