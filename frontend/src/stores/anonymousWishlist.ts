import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AnonymousWishlist {
  itemIds: number[];
  add: (itemId: number) => void;
  remove: (itemId: number) => void;
}

/** Favorites of a visitor who is not signed in. They move to the account after signing in. */
export const useAnonymousWishlist = create<AnonymousWishlist>()(
  persist(
    set => ({
      itemIds: [],
      add: itemId => set(({ itemIds }) => ({ itemIds: [...new Set([...itemIds, itemId])] })),
      remove: itemId => set(({ itemIds }) => ({ itemIds: itemIds.filter(id => id !== itemId) })),
    }),
    { name: 'anonymous-wishlist' },
  ),
);
