import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/authStore';

type RetriableConfig = InternalAxiosRequestConfig & { isRetry?: boolean };

/** Timeout for requests with files, they take long on a slow connection. */
export const UPLOAD_TIMEOUT = 120_000;

const LOST_RACE_DELAY = 300;

const api = axios.create({ baseURL: '/api/v1/', timeout: 15_000 });

api.interceptors.request.use(config => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const requestAccessToken = () =>
  axios.post<{ access: string }>('/api/v1/token/refresh/', null, { timeout: 15_000 });

/** Tabs share the cookie with the refresh token, so they have to take turns. */
const withRefreshLock = async <T>(request: () => Promise<T>): Promise<T> =>
  // Not available in old browsers and without HTTPS.
  navigator.locks ? navigator.locks.request('refresh-token', request) : request();

let refreshRequest: Promise<string> | null = null;

/**
 * Gets a new access token. The refresh token is in an HttpOnly cookie, so the browser sends it by itself.
 * It works only once, so parallel calls share one request.
 */
export function refreshAccessToken(): Promise<string> {
  refreshRequest ??= withRefreshLock(() =>
    requestAccessToken().catch(async (error: AxiosError) => {
      if (error.response?.status !== 401) throw error;
      // Another tab may have used the token first, then the cookie has a new one in a moment.
      await new Promise(resolve => setTimeout(resolve, LOST_RACE_DELAY));
      return requestAccessToken();
    }),
  )
    .then(({ data }) => {
      useAuthStore.getState().setAccessToken(data.access);
      return data.access;
    })
    .catch((error: AxiosError) => {
      if (error.response?.status === 401) {
        useAuthStore.getState().clear();
      }
      throw error;
    })
    .finally(() => {
      refreshRequest = null;
    });
  return refreshRequest;
}

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetriableConfig | undefined;
  const { user } = useAuthStore.getState();
  if (error.response?.status !== 401 || !user || !config || config.isRetry) {
    throw error;
  }
  try {
    await refreshAccessToken();
  } catch {
    throw error;
  }
  return api({ ...config, isRetry: true } as RetriableConfig);
});

export default api;
