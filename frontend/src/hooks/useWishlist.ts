import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { getErrorCode } from '../lib/errors';
import { useAnonymousWishlist } from '../stores/anonymousWishlist';
import { useCurrentUser } from '../stores/authStore';
import type { WishlistEntry } from '../types';
import { fetchPublicItems } from './useItems';

const WISHLIST_KEY = ['wishlist'];
const MAX_ANONYMOUS_ITEMS = 100;

const useWishlistEntries = () => {
  const user = useCurrentUser();
  return useQuery({
    queryKey: WISHLIST_KEY,
    queryFn: async () => (await api.get<WishlistEntry[]>('/wishlist/')).data,
    enabled: !!user,
  });
};

/** Favorite listings, from the account or from this browser when the user is not signed in. */
export const useWishlistItems = () => {
  const user = useCurrentUser();
  const entries = useWishlistEntries();
  const itemIds = useAnonymousWishlist(state => state.itemIds);
  const anonymousItems = useQuery({
    queryKey: ['anonymousWishlist', itemIds],
    queryFn: () => fetchPublicItems({ id__in: itemIds.join(','), limit: MAX_ANONYMOUS_ITEMS }),
    // Without it the whole list would blink after every removed item.
    placeholderData: keepPreviousData,
    enabled: !user && itemIds.length > 0,
  });

  if (user) {
    const { isLoading, error, refetch } = entries;
    return { items: entries.data?.map(entry => entry.item_details) ?? [], isLoading, error, refetch };
  }
  const { data, isLoading, error, refetch } = anonymousItems;
  const items = data?.results.filter(({ id }) => itemIds.includes(id)) ?? [];
  return { items, isLoading, error, refetch };
};

/** State of the "favorite" button of one listing. */
export const useWishlistToggle = (itemId: number) => {
  const user = useCurrentUser();
  const queryClient = useQueryClient();
  const { data: entries } = useWishlistEntries();
  const { itemIds, add, remove } = useAnonymousWishlist();
  const entry = entries?.find(({ item }) => item === itemId);
  const isInWishlist = user ? !!entry : itemIds.includes(itemId);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) {
        (isInWishlist ? remove : add)(itemId);
      } else if (entry) {
        await api.delete(`/wishlist/${entry.id}/`);
      } else {
        await api.post('/wishlist/', { item: itemId }).catch(error => {
          // Added in another tab, so the goal is reached anyway.
          if (getErrorCode(error) !== 'already_in_wishlist') throw error;
        });
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: WISHLIST_KEY }),
  });

  return { isInWishlist, toggle: () => mutation.mutate(), isPending: mutation.isPending };
};
