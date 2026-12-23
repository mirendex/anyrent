import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ListingFormValues } from '../components/listings/listingFormValues';

interface DraftListingState {
  draft: Partial<ListingFormValues>;
  saveDraft: (draft: ListingFormValues) => void;
  clearDraft: () => void;
}

/** A new listing that is not published yet. It survives signing in and page reloads. */
export const useDraftListingStore = create<DraftListingState>()(
  persist(
    set => ({
      draft: {},
      saveDraft: draft => set({ draft }),
      clearDraft: () => set({ draft: {} }),
    }),
    {
      name: 'listing-draft',
      // Files and dates cannot be saved as JSON, they stay only in memory.
      partialize: ({ draft }) => ({ draft: { ...draft, images: undefined, unavailable_periods: undefined } }),
    },
  ),
);
