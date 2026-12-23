import { useEffect } from 'react';
import { useMarkNotificationsAsRead } from '../../hooks/useNotifications';
import type { Notification } from '../../types';

/** Marks the notifications as read as soon as they are shown. */
export function useMarkAsRead(notifications: Notification[]) {
  const { mutate } = useMarkNotificationsAsRead();
  // A string, so that the effect does not depend on the identity of the array.
  const unreadIds = notifications
    .filter(notification => !notification.is_read)
    .map(notification => notification.id)
    .join();

  useEffect(() => {
    if (unreadIds) mutate(unreadIds.split(',').map(Number));
  }, [unreadIds, mutate]);
}
