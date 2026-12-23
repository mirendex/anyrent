import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, expect, it, vi } from 'vitest';
import { useAnonymousWishlist } from '../stores/anonymousWishlist';
import { useAuthStore } from '../stores/authStore';
import { useDraftListingStore } from '../stores/draftListingStore';
import { EMPTY_LISTING } from '../components/listings/listingFormValues';
import api from './api';
import { queryClient } from './queryClient';
import { syncAnonymousWishlist } from './session';

const user = { id: 1, phone_number: '12125550101', email: null };

const failWith = (status?: number) =>
  new AxiosError(
    '',
    undefined,
    undefined,
    null,
    status ? ({ status, data: {} } as AxiosResponse) : undefined,
  );

beforeEach(() => {
  vi.restoreAllMocks();
  useAuthStore.setState({ user });
  useAnonymousWishlist.setState({ itemIds: [1, 2, 3] });
});

it('the cache is cleared when the user changes, but not when the profile does', () => {
  queryClient.setQueryData(['bookings'], []);
  useAuthStore.getState().setUser({ ...user, email: 'new@example.com' });
  expect(queryClient.getQueryData(['bookings'])).toEqual([]);

  useAuthStore.getState().clear();
  expect(queryClient.getQueryData(['bookings'])).toBeUndefined();
});

it('a listing draft is kept when a visitor signs in, but not for the next user', () => {
  const { saveDraft, clearDraft } = useDraftListingStore.getState();
  clearDraft();
  useAuthStore.getState().clear();
  saveDraft({ ...EMPTY_LISTING, name: 'Tent' });
  useAuthStore.getState().setUser(user);
  expect(useDraftListingStore.getState().draft.name).toBe('Tent');
  useAuthStore.getState().clear();
  expect(useDraftListingStore.getState().draft).toEqual({});
});

it('signing in as another user in another tab changes the user of this one', () => {
  useAuthStore.setState({ accessToken: 'old' });
  localStorage.setItem('auth-storage', JSON.stringify({ state: { user: { ...user, id: 2 } }, version: 0 }));
  window.dispatchEvent(new StorageEvent('storage', { key: 'auth-storage' }));
  expect(useAuthStore.getState()).toMatchObject({ user: { id: 2 }, accessToken: null });
});

it('favorites that could not be moved to the account stay in the browser', async () => {
  vi.spyOn(api, 'post')
    .mockRejectedValueOnce(failWith(400)) // already there
    .mockRejectedValueOnce(failWith(502))
    .mockResolvedValueOnce({});
  await syncAnonymousWishlist();
  expect(useAnonymousWishlist.getState().itemIds).toEqual([2]);
});

it('without a connection favorites are not sent one after another', async () => {
  const post = vi.spyOn(api, 'post').mockRejectedValue(failWith());
  await syncAnonymousWishlist();
  expect(post).toHaveBeenCalledTimes(1);
  expect(useAnonymousWishlist.getState().itemIds).toEqual([1, 2, 3]);
});
