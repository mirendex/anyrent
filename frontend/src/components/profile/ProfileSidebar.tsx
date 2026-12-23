import { NavLink } from 'react-router-dom';
import { Bell, Heart, History, LogOut, MessageSquare, Package, Settings, User } from 'lucide-react';
import { useLogout } from '../../hooks/useAuth';
import { useIndicators } from '../../hooks/useIndicators';
import { useMyProfile } from '../../hooks/useProfile';
import { Card } from '../ui/Card';
import { ProfileHeader } from './ProfileHeader';

const MENU_ITEMS = [
  { icon: User, label: 'Profile', path: '/profile' },
  { icon: Package, label: 'My listings', path: '/profile/listings' },
  { icon: History, label: 'Bookings', path: '/profile/history' },
  { icon: Heart, label: 'Favorites', path: '/profile/favorites' },
  { icon: Settings, label: 'Settings', path: '/profile/settings' },
  { icon: Bell, label: 'Notifications', path: '/profile/notifications' },
  { icon: MessageSquare, label: 'Support', path: '/profile/support' },
];

const MENU_ITEM = 'w-full flex items-center gap-3 px-4 py-3 rounded-full transition-colors';

export const ProfileSidebar = () => {
  const { data: profile } = useMyProfile();
  const { hasPendingRequests } = useIndicators();
  const logout = useLogout();

  return (
    <Card>
      {profile ? (
        <ProfileHeader profile={profile} />
      ) : (
        <div className="w-24 h-24 mx-auto mb-20 rounded-full bg-gray-200 animate-pulse" />
      )}
      <nav className="space-y-2">
        {MENU_ITEMS.map(({ icon: Icon, label, path }) => (
          <NavLink
            key={path}
            to={path}
            end
            className={({ isActive }) =>
              `${MENU_ITEM} ${isActive ? 'bg-purple-main text-white' : 'hover:bg-gray-50 text-gray-700'}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="h-5 w-5" />
                {label}
                {/* The open page shows the requests itself. */}
                {path === '/profile/history' && hasPendingRequests && !isActive && (
                  <span
                    className="ml-auto w-2.5 h-2.5 rounded-full bg-indicator"
                    role="img"
                    aria-label="There are new requests"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className={`${MENU_ITEM} text-red hover:bg-gray-50 disabled:opacity-50`}
        >
          <LogOut className="h-5 w-5" />
          Sign out
        </button>
      </nav>
    </Card>
  );
};
