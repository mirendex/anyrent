import { useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { useUnreadNotificationsCount } from '../../hooks/useNotifications';
import { NotificationDropdown } from './NotificationDropdown';

/** Bell with the number of unread notifications. Opens the list of the latest ones. */
export const NotificationBadge = () => {
  const unreadCount = useUnreadNotificationsCount();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = () => setIsOpen(false);
  useClickOutside(containerRef, close);

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={event => {
        if (event.key === 'Escape') close();
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative block hover:text-purple-main transition-colors duration-200"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} new` : 'Notifications'}
        aria-expanded={isOpen}
      >
        <Bell className="h-5 w-5 md:h-6 md:w-6" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-indicator ring-2 ring-white text-white text-[10px] font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      {isOpen && <NotificationDropdown onClose={close} />}
    </div>
  );
};
