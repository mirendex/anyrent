import { Link } from 'react-router-dom';
import { ArrowRight, Bell } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Spinner } from '../ui/Spinner';
import { NotificationCard } from './NotificationCard';
import { useMarkAsRead } from './useMarkAsRead';

const LATEST_COUNT = 5;

/** The latest notifications under the bell in the header. */
export const NotificationDropdown = ({ onClose }: { onClose: () => void }) => {
  const { data, error } = useNotifications();
  const latest = data?.slice(0, LATEST_COUNT) ?? [];
  useMarkAsRead(latest);

  return (
    <div className="absolute right-0 z-[100] mt-2 w-[calc(100vw-32px)] max-w-sm md:w-80 bg-white rounded-[30px] border border-gray-200 overflow-hidden animate-slide-down">
      <h3 className="px-4 pt-5 pb-3 border-b border-gray-100 font-semibold text-content-main">
        Notifications
      </h3>
      <div className="max-h-[320px] overflow-y-auto scrollbar-hide p-3 space-y-3">
        {latest.map(notification => (
          <NotificationCard key={notification.id} notification={notification} onOpen={onClose} />
        ))}
        {!data && (error ? <ErrorMessage error={error} /> : <Spinner className="py-8" />)}
        {data?.length === 0 && (
          <div className="flex flex-col items-center py-9">
            <Bell className="w-10 h-10 text-gray-300 mb-3" />
            <p className="text-content-dop text-center">You have no notifications</p>
          </div>
        )}
      </div>
      <Link
        to="/profile/notifications"
        onClick={onClose}
        className="flex items-center justify-center gap-2 py-3 border-t border-gray-100 font-medium text-purple-main hover:bg-purple-50 transition-colors"
      >
        All notifications
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
};
