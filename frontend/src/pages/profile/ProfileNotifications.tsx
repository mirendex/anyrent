import { useState } from 'react';
import { Bell, Trash2 } from 'lucide-react';
import { NotificationCard } from '../../components/notifications/NotificationCard';
import { PushSettings } from '../../components/notifications/PushSettings';
import { useMarkAsRead } from '../../components/notifications/useMarkAsRead';
import { MobileProfileHeader } from '../../components/profile/MobileProfileHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { ErrorState } from '../../components/ui/ErrorState';
import { Spinner } from '../../components/ui/Spinner';
import { useClearNotifications, useNotifications } from '../../hooks/useNotifications';
import { usePageMeta } from '../../hooks/usePageMeta';

/** `type` is the beginning of the notification type, so that "booking" covers all the booking statuses. */
const FILTERS = [
  { label: 'All', type: '' },
  { label: 'Messages', type: 'message' },
  { label: 'Bookings', type: 'booking' },
  { label: 'Reviews', type: 'review' },
  { label: 'System', type: 'system' },
];

const ProfileNotifications = () => {
  usePageMeta({
    title: 'Notifications | AnyRent',
    description: 'Messages, booking requests and reviews.',
    noindex: true,
  });

  const [filter, setFilter] = useState('');
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useNotifications();
  const clearAll = useClearNotifications();
  const notifications = data?.filter(({ notification_type }) => notification_type.startsWith(filter)) ?? [];
  useMarkAsRead(notifications);

  return (
    <>
      <MobileProfileHeader title="Notifications" />
      <Card>
        <div
          className={`items-center justify-end md:justify-between mb-6 md:flex ${data?.length ? 'flex' : 'hidden'}`}
        >
          <h1 className="hidden md:block text-2xl font-bold">Notifications</h1>
          {!!data?.length && (
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              onClick={() => clearAll.mutate()}
              loading={clearAll.isPending}
            >
              Clear all
            </Button>
          )}
        </div>
        <ErrorMessage error={clearAll.error} className="mb-6" />

        <PushSettings />

        <div className="flex flex-wrap gap-2 mb-6">
          {FILTERS.map(({ label, type }) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              aria-pressed={filter === type}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                filter === type ? 'bg-purple-main text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {!data &&
          (error ? (
            <ErrorState title="Your notifications couldn't be loaded" error={error} onRetry={refetch} />
          ) : (
            <Spinner />
          ))}
        <div className="space-y-3">
          {notifications.map(notification => (
            <NotificationCard key={notification.id} notification={notification} />
          ))}
        </div>
        {data && notifications.length === 0 && !hasNextPage && (
          <EmptyState
            icon={Bell}
            title="No notifications"
            message="New messages, booking requests and reviews will appear here."
          />
        )}
        {hasNextPage && (
          <div className="mt-6 text-center">
            <Button variant="outline" onClick={() => fetchNextPage()} loading={isFetchingNextPage}>
              Show more
            </Button>
          </div>
        )}
      </Card>
    </>
  );
};

export default ProfileNotifications;
