import { usePendingRequestsCount } from './useBookings';
import { useChats } from './useChats';

/** Red dots in the navigation. */
export const useIndicators = () => {
  const { data: chats = [] } = useChats();
  return {
    hasUnreadMessages: chats.some(chat => chat.last_message_details?.is_unread),
    hasPendingRequests: usePendingRequestsCount() > 0,
  };
};
