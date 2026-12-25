import { useEffect } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import api from '../lib/api';
import { Socket } from '../lib/socket';
import { useCurrentUser } from '../stores/authStore';
import type { Notification, Page } from '../types';
import { BOOKINGS_KEY } from './useBookings';
import { CHATS_KEY } from './useChats';
import { itemKeys } from './useItems';

const PAGE_SIZE = 20;
const NOTIFICATIONS_KEY = ['notifications'];
const LIST_KEY = [...NOTIFICATIONS_KEY, 'list'];
const UNREAD_COUNT_KEY = [...NOTIFICATIONS_KEY, 'unreadCount'];

type NotificationEvent =
  { type: 'new_notification'; notification: Notification } | { type: 'unread_count'; count: number };

/** Keeps notifications, chats and bookings up to date. Mounted once for the whole application. */
export const useNotificationSocket = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  useEffect(() => {
    if (!userId) return;
    const socket = new Socket<NotificationEvent>('/ws/notifications/', {
      onEvent: event => {
        queryClient.invalidateQueries({ queryKey: LIST_KEY });
        if (event.type === 'unread_count') {
          queryClient.setQueryData(UNREAD_COUNT_KEY, event.count);
          return;
        }
        const { notification_type: type } = event.notification;
        if (type === 'message') {
          queryClient.invalidateQueries({ queryKey: CHATS_KEY });
        } else if (type.startsWith('booking')) {
          queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
        } else if (type === 'listing') {
          queryClient.invalidateQueries({ queryKey: itemKeys.all });
        }
      },
    });
    return () => socket.close();
  }, [queryClient, userId]);
};

export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: LIST_KEY,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<Notification>>('/notifications/', {
          params: { limit: PAGE_SIZE, offset: pageParam },
        })
      ).data,
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => (lastPage.next ? pages.length * PAGE_SIZE : undefined),
    select: ({ pages }) => pages.flatMap(page => page.results),
  });

export const useUnreadNotificationsCount = () => {
  const user = useCurrentUser();
  const { data = 0 } = useQuery({
    queryKey: UNREAD_COUNT_KEY,
    queryFn: async () => (await api.get<{ count: number }>('/notifications/unread-count/')).data.count,
    enabled: !!user,
  });
  return data;
};

const refreshNotifications = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });

export const useMarkNotificationsAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => api.post('/notifications/mark-read/', { notification_ids: ids }),
    onSuccess: () => refreshNotifications(queryClient),
  });
};

export const useDeleteNotification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/notifications/${id}/`),
    onSuccess: () => refreshNotifications(queryClient),
  });
};

export const useClearNotifications = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete('/notifications/clear_all/'),
    onSuccess: () => refreshNotifications(queryClient),
  });
};
