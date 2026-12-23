import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';

const STORAGE_KEY = 'auth-storage';

interface AuthState {
  user: User | null;
  /** Kept only in memory. The refresh token is in an HttpOnly cookie. */
  accessToken: string | null;
  /** False until the saved session is checked on startup. */
  isReady: boolean;
  setUser: (user: User) => void;
  setAccessToken: (accessToken: string) => void;
  setReady: () => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      user: null,
      accessToken: null,
      isReady: false,
      setUser: user => set({ user }),
      setAccessToken: accessToken => set({ accessToken }),
      setReady: () => set({ isReady: true }),
      clear: () => set({ user: null, accessToken: null }),
    }),
    // A saved user means that there is a session to restore, see lib/session.ts.
    { name: STORAGE_KEY, partialize: ({ user }) => ({ user }) },
  ),
);

// Tabs share the refresh cookie, so signing in or out in one of them changes the user of all the others.
window.addEventListener('storage', ({ key }) => {
  if (key !== STORAGE_KEY) return;
  useAuthStore.persist.rehydrate();
  useAuthStore.setState({ accessToken: null });
});

export const useCurrentUser = () => useAuthStore(state => state.user);
