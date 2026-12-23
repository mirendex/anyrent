import axios from 'axios';
import type { UserProfile } from '../types';
import { useAuthStore } from '../stores/authStore';
import { useAnonymousWishlist } from '../stores/anonymousWishlist';
import api, { refreshAccessToken } from './api';

async function loadUser() {
  const { data } = await api.get<UserProfile>('/userprofiles/me/');
  useAuthStore.getState().setUser(data.user);
}

/**
 * Moves the favorites collected before signing in to the account. The ones that could not be sent stay in
 * this browser until the next visit. One by one, because the server limits the number of parallel requests.
 */
export async function syncAnonymousWishlist() {
  const { itemIds, remove } = useAnonymousWishlist.getState();
  for (const item of itemIds) {
    try {
      await api.post('/wishlist/', { item });
      remove(item);
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (!status) return; // no connection
      // The item is in the account already or does not exist any more.
      if (status === 400 || status === 404) remove(item);
    }
  }
}

/** Continues the previous session after a page reload: the access token lives only in memory. */
export async function restoreSession() {
  if (useAuthStore.getState().user) {
    try {
      await refreshAccessToken();
      await syncAnonymousWishlist();
      await loadUser();
    } catch {
      // An expired session is already cleared. When the server is unreachable the user stays signed in.
    }
  }
  useAuthStore.getState().setReady();
}

export async function login(phoneNumber: string, password: string) {
  const { data } = await api.post<{ access: string }>('/token/', { phone_number: phoneNumber, password });
  useAuthStore.getState().setAccessToken(data.access);
  // Before the user is set: the pages load the favorites of the account right after that.
  await syncAnonymousWishlist();
  await loadUser();
}
