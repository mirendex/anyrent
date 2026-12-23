import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, expect, it, vi } from 'vitest';
import { useAuthStore } from '../stores/authStore';
import api from './api';

/** A server that accepts only the "new" access token. */
const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
  const isAllowed = config.headers.Authorization === 'Bearer new';
  const response = { status: isAllowed ? 200 : 401, statusText: '', data: 'ok', headers: {}, config };
  if (!isAllowed) throw new AxiosError('401', undefined, config, null, response);
  return response;
});

beforeEach(() => {
  vi.restoreAllMocks();
  adapter.mockClear();
  api.defaults.adapter = adapter;
  useAuthStore.setState({ accessToken: 'old', user: { id: 1, phone_number: '12125550101', email: null } });
});

it('refreshes an expired token once for parallel requests and repeats them', async () => {
  const refresh = vi.spyOn(axios, 'post').mockResolvedValue({ data: { access: 'new' } });
  const responses = await Promise.all([api.get('/items/'), api.get('/bookings/')]);
  expect(responses.map(({ data }) => data)).toEqual(['ok', 'ok']);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(adapter).toHaveBeenCalledTimes(4);
});

const expired = new AxiosError('401', undefined, undefined, null, {
  status: 401,
  statusText: '',
  data: {},
  headers: {},
  config: {} as InternalAxiosRequestConfig,
});

it('tries again when another tab has used the refresh token first', async () => {
  vi.spyOn(axios, 'post')
    .mockRejectedValueOnce(expired)
    .mockResolvedValue({ data: { access: 'new' } });
  expect((await api.get('/items/')).data).toBe('ok');
  expect(useAuthStore.getState().user).not.toBeNull();
});

it('signs the user out when the session has expired', async () => {
  vi.spyOn(axios, 'post').mockRejectedValue(expired);
  await expect(api.get('/items/')).rejects.toThrow('401');
  expect(useAuthStore.getState().user).toBeNull();
});
