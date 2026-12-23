import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { useCurrentUser } from '../stores/authStore';
import type { ApiDateRange, Booking } from '../types';
import { itemKeys } from './useItems';

export const BOOKINGS_KEY = ['bookings'];

/** Bookings of the current user, both as a renter and as an owner. */
export const useBookings = () => {
  const user = useCurrentUser();
  return useQuery({
    queryKey: BOOKINGS_KEY,
    queryFn: async () => (await api.get<Booking[]>('/bookings/')).data,
    enabled: !!user,
  });
};

/** Number of requests that wait for an answer of the current user. */
export const usePendingRequestsCount = () => {
  const user = useCurrentUser();
  const { data: bookings = [] } = useBookings();
  return bookings.filter(booking => booking.status === 'pending' && booking.owner_id === user?.id).length;
};

/** The result is returned to the mutation, so it stays pending until the new data is loaded. */
const refreshAfterChange = (queryClient: QueryClient, booking: Pick<Booking, 'item'>) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }),
    // The calendar of the listing has changed too.
    queryClient.invalidateQueries({ queryKey: itemKeys.detail(booking.item) }),
  ]);

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ApiDateRange & { item: number }) =>
      (await api.post<Booking>('/bookings/', data)).data,
    // Also after an error: the dates may have been taken by somebody else.
    onSettled: (_booking, _error, data) => refreshAfterChange(queryClient, data),
  });
};

interface StatusChange {
  id: number;
  status: 'approved' | 'rejected' | 'cancelled';
  reason?: string;
}

export const useUpdateBookingStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: StatusChange) =>
      (await api.patch<Booking>(`/bookings/${id}/`, data)).data,
    onSuccess: booking => refreshAfterChange(queryClient, booking),
  });
};

export const useConfirmReturn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.post<Booking>(`/bookings/${id}/confirm_return/`)).data,
    onSuccess: booking => refreshAfterChange(queryClient, booking),
  });
};

/** Downloads the rental agreement in PDF. */
export const useDownloadAgreement = () =>
  useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.get<Blob>(`/bookings/${id}/download_agreement/`, { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `anyrent-rental-agreement-${id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
