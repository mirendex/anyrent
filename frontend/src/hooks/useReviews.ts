import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { Review } from '../types';
import { BOOKINGS_KEY } from './useBookings';
import { PUBLIC_PROFILE_KEY } from './useProfile';

const REVIEWS_KEY = ['reviews'];

/** Published reviews about a user. */
export const useReviews = (userId: number) =>
  useQuery({
    queryKey: [...REVIEWS_KEY, userId],
    queryFn: async () => (await api.get<Review[]>('/reviews/', { params: { reviewee_id: userId } })).data,
    enabled: Number.isInteger(userId),
  });

export const useCreateReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { booking: number; rating: number; comment: string }) =>
      (await api.post<Review>('/reviews/', data)).data,
    onSuccess: () => {
      // The answer to a review of the other side publishes both of them.
      queryClient.invalidateQueries({ queryKey: REVIEWS_KEY });
      queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
      queryClient.invalidateQueries({ queryKey: PUBLIC_PROFILE_KEY });
    },
  });
};
