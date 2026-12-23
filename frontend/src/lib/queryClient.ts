import { QueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuthStore } from '../stores/authStore';
import { useDraftListingStore } from '../stores/draftListingStore';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Answers like 404 will not change, only network and server errors are worth another try.
      retry: (failures, error) => {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        return failures < 2 && (status === undefined || status >= 500);
      },
    },
  },
});

// Data of one user must never be shown to the next one, no matter how the session has ended.
useAuthStore.subscribe(({ user }, previous) => {
  if (user?.id === previous.user?.id) return;
  queryClient.clear();
  // A draft that was started before signing in is kept.
  if (previous.user) useDraftListingStore.getState().clearDraft();
});
