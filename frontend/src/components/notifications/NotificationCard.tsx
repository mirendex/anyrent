import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle,
  ClipboardCheck,
  Clock,
  MessageCircle,
  Star,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useDeleteNotification } from '../../hooks/useNotifications';
import type { Notification, NotificationType } from '../../types';
import { formatDateTime } from '../../utils/dates';
import { toSafeInternalPath } from '../../utils/safeUrl';
import { ErrorMessage } from '../ui/ErrorMessage';
import { UserAvatar } from '../ui/UserAvatar';

const ICONS: Record<NotificationType, { icon: LucideIcon; color: string }> = {
  message: { icon: MessageCircle, color: 'text-blue-500' },
  booking_request: { icon: Calendar, color: 'text-purple-main' },
  booking_approved: { icon: CheckCircle, color: 'text-green-main' },
  booking_rejected: { icon: XCircle, color: 'text-red' },
  booking_cancelled: { icon: XCircle, color: 'text-red' },
  booking_completed: { icon: CheckCheck, color: 'text-green-main' },
  booking_expired: { icon: Clock, color: 'text-gray-500' },
  review: { icon: Star, color: 'text-amber-500' },
  listing: { icon: ClipboardCheck, color: 'text-purple-main' },
  system: { icon: Bell, color: 'text-gray-500' },
};

const NotificationContent = ({ notification }: { notification: Notification }) => {
  const { title, message, sender_details: sender, is_read, created_at } = notification;
  const { icon: Icon, color } = ICONS[notification.notification_type];
  return (
    <>
      <h4 className="mb-2 pr-8 font-semibold text-sm text-content-main">
        {!is_read && (
          <span
            className="inline-block mr-2 mb-0.5 w-2 h-2 rounded-full bg-purple-main"
            role="img"
            aria-label="New"
          />
        )}
        {title}
      </h4>
      <p className="mb-3 text-sm text-content-dop line-clamp-2">{message}</p>
      <div className="flex items-center gap-2">
        <span className="w-6 h-6 p-1 rounded-full bg-lightMain">
          <Icon className={`h-full w-full ${color}`} />
        </span>
        {sender && <UserAvatar user={sender} size={24} />}
        <span className="ml-auto text-xs text-content-dop">{formatDateTime(created_at)}</span>
      </div>
    </>
  );
};

interface NotificationCardProps {
  notification: Notification;
  /** Called when the user follows the notification. */
  onOpen?: () => void;
}

export const NotificationCard = ({ notification, onOpen }: NotificationCardProps) => {
  const remove = useDeleteNotification();
  const path = toSafeInternalPath(notification.data.url);
  const content = <NotificationContent notification={notification} />;

  return (
    <div
      className={`relative rounded-3xl border border-gray-200 hover:border-purple-main transition
        ${notification.is_read ? 'bg-white' : 'bg-gray-50'} ${remove.isPending ? 'opacity-50' : ''}`}
    >
      {path ? (
        <Link to={path} onClick={onOpen} className="block p-4">
          {content}
        </Link>
      ) : (
        <div className="p-4">{content}</div>
      )}
      <button
        type="button"
        onClick={() => remove.mutate(notification.id)}
        disabled={remove.isPending}
        className="absolute top-3 right-3 p-1.5 rounded-full bg-white shadow-sm text-gray-400 hover:text-red hover:bg-red-50 transition-colors"
        aria-label="Delete notification"
      >
        <X size={16} />
      </button>
      <ErrorMessage error={remove.error} className="m-3 mt-0" />
    </div>
  );
};
