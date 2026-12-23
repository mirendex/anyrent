import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isPushSupported, isSubscribedToPush, subscribeToPush, unsubscribeFromPush } from '../lib/push';

const PUSH_KEY = ['pushSubscription'];

/** Push notifications of this browser. They come even when the site is closed. */
export const usePushNotifications = () => {
  const queryClient = useQueryClient();
  const { data: isSubscribed = false, isLoading } = useQuery({
    queryKey: PUSH_KEY,
    queryFn: isSubscribedToPush,
    enabled: isPushSupported,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: PUSH_KEY });
  const subscribe = useMutation({ mutationFn: subscribeToPush, onSettled: refresh });
  const unsubscribe = useMutation({ mutationFn: unsubscribeFromPush, onSettled: refresh });

  return {
    isSupported: isPushSupported,
    isSubscribed,
    isPending: isLoading || subscribe.isPending || unsubscribe.isPending,
    subscribe,
    unsubscribe,
  };
};
