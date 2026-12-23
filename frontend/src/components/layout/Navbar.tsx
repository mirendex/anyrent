import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Menu, MessageSquare, PlusCircle, User, X } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useIndicators } from '../../hooks/useIndicators';
import { CreateListingPage, FavoritesPage, MessagesPage, ProfilePage } from '../../pages';
import { useCurrentUser } from '../../stores/authStore';
import { NotificationBadge } from '../notifications/NotificationBadge';
import { IndicatorDot } from '../ui/IndicatorDot';
import { CategoryMenu } from './CategoryMenu';
import { CitySelector } from './CitySelector';
import { HomeLink } from './HomeLink';
import { SearchBar } from './SearchBar';

const ICON_LINK = 'relative text-content-main hover:text-purple-main transition-colors duration-200';

/** Header of the site on wide screens. */
export const Navbar = () => {
  const user = useCurrentUser();
  const { hasUnreadMessages, hasPendingRequests } = useIndicators();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  useClickOutside(menuRef, closeMenu);

  return (
    <nav className="sticky top-0 z-50 bg-white rounded-b-[30px]">
      <div className="page-container flex items-center justify-between py-4">
        <div className="flex items-center gap-3 lg:gap-6">
          <HomeLink className="text-2xl font-bold text-purple-main">AnyRent</HomeLink>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(isOpen => !isOpen)}
              className="flex items-center justify-center w-10 h-10 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors duration-200"
              aria-label={isMenuOpen ? 'Close the category menu' : 'Open the category menu'}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            {isMenuOpen && <CategoryMenu onClose={closeMenu} />}
          </div>
        </div>

        <div className="flex-1 min-w-0 mx-4 lg:mx-6 max-w-xl">
          <SearchBar />
        </div>

        <div className="flex flex-shrink-0 items-center gap-4 lg:gap-6">
          <Link
            to="/create"
            aria-label="Rent out"
            onMouseEnter={CreateListingPage.preload}
            className="bg-purple-main hover:bg-purple-dark text-white p-2.5 lg:px-6 rounded-full transition-colors duration-200 flex items-center gap-2 whitespace-nowrap"
          >
            <PlusCircle className="h-5 w-5" />
            <span className="hidden lg:inline">Rent out</span>
          </Link>
          {user && <NotificationBadge />}
          <Link
            to="/messages"
            onMouseEnter={MessagesPage.preload}
            className={ICON_LINK}
            aria-label="Messages"
          >
            <MessageSquare className="h-6 w-6" />
            {hasUnreadMessages && <IndicatorDot />}
          </Link>
          <CitySelector />
          <Link
            to="/profile/favorites"
            onMouseEnter={FavoritesPage.preload}
            className={ICON_LINK}
            aria-label="Favorites"
          >
            <Heart className="h-6 w-6" />
          </Link>
          <Link to="/profile" onMouseEnter={ProfilePage.preload} className={ICON_LINK} aria-label="Profile">
            <User className="h-6 w-6" />
            {hasPendingRequests && <IndicatorDot />}
          </Link>
        </div>
      </div>
    </nav>
  );
};
