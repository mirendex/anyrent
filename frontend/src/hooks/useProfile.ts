import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { takeInitialPageData } from '../lib/initialPageData';
import { useAuthStore, useCurrentUser } from '../stores/authStore';
import type { PublicUserProfile, User, UserProfile } from '../types';

const MY_PROFILE_KEY = ['myProfile'];
export const PUBLIC_PROFILE_KEY = ['publicProfile'];

export const useMyProfile = () => {
  const user = useCurrentUser();
  return useQuery({
    queryKey: MY_PROFILE_KEY,
    queryFn: async () => (await api.get<UserProfile>('/userprofiles/me/')).data,
    enabled: !!user,
  });
};

export interface ProfileUpdate {
  first_name?: string;
  last_name?: string;
  bio?: string;
  city_id?: number | null;
  /** Null removes the current picture. */
  profile_picture?: File | null;
}

export const useUpdateMyProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (changes: ProfileUpdate) => {
      const form = new FormData();
      Object.entries(changes).forEach(([field, value]) => {
        if (value !== undefined) form.append(field, value instanceof File ? value : String(value ?? ''));
      });
      return (await api.patch<UserProfile>('/userprofiles/me/', form)).data;
    },
    onSuccess: profile => {
      queryClient.setQueryData(MY_PROFILE_KEY, profile);
      queryClient.invalidateQueries({ queryKey: [...PUBLIC_PROFILE_KEY, profile.user.id] });
    },
  });
};

export const useUpdateEmail = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (email: string | null) => (await api.patch<User>('/users/me/', { email })).data,
    onSuccess: user => {
      useAuthStore.getState().setUser(user);
      queryClient.invalidateQueries({ queryKey: MY_PROFILE_KEY });
    },
  });
};

export const usePublicProfile = (userId: number | undefined) =>
  useQuery({
    queryKey: [...PUBLIC_PROFILE_KEY, userId],
    queryFn: async () => (await api.get<PublicUserProfile>(`/public-profiles/${userId}/`)).data,
    initialData: () => {
      const profile = takeInitialPageData<PublicUserProfile>();
      return profile?.id === userId ? profile : undefined;
    },
    enabled: Number.isInteger(userId),
  });
