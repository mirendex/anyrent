import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { forgetPushSubscription, isSubscribedToPush, subscribeToPush } from '../lib/push';
import { login } from '../lib/session';
import { useAuthStore } from '../stores/authStore';

interface Credentials {
  phone_number: string;
  password: string;
}

/** Channel through which a confirmation code was sent. */
export type CodeChannel = 'telegram' | 'sms' | 'console';

export const useLogin = () =>
  useMutation({
    mutationFn: ({ phone_number, password }: Credentials) => login(phone_number, password),
  });

/** First step of the registration: sends a confirmation code. */
export const useRegister = () =>
  useMutation({
    mutationFn: async (data: Credentials & { first_name: string }) =>
      (await api.post<{ sent_via: CodeChannel }>('/register/', data)).data,
  });

/** Second step: creates the account, but does not sign in. */
export const useConfirmRegistration = () =>
  useMutation({
    mutationFn: (code: string) => api.post('/register/confirm/', { code }),
  });

export const useLogout = () => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async () => {
      // First, while the user still has access to the subscription.
      await forgetPushSubscription();
      await api.post('/logout/');
    },
    // Even if the request fails, the user must be signed out in this browser.
    onSettled: () => {
      useAuthStore.getState().clear();
      navigate('/auth');
    },
  });
};

export const useRequestPasswordReset = () =>
  useMutation({
    mutationFn: (data: { phone_number: string }) => api.post('/password/reset/request/', data),
  });

export const useVerifyPasswordResetCode = () =>
  useMutation({
    mutationFn: (data: { phone_number: string; code: string }) => api.post('/password/reset/verify/', data),
  });

export const useSetNewPassword = () =>
  useMutation({
    mutationFn: (data: {
      phone_number: string;
      code: string;
      new_password1: string;
      new_password2: string;
    }) => api.post('/password/reset/set-password/', data),
  });

/** Changing the password signs the user out on all the other devices. */
export const useChangePassword = () =>
  useMutation({
    mutationFn: async (data: {
      current_password: string;
      new_password: string;
      new_password_confirm: string;
    }) => {
      const hadPush = await isSubscribedToPush().catch(() => false);
      await api.post('/users/me/change-password/', data);
      // The server has removed the subscriptions of all the devices, including this one.
      if (hadPush) await subscribeToPush().catch(() => undefined);
    },
  });

export const useDeleteAccount = () => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (password: string) => api.delete('/users/me/delete/', { data: { password } }),
    onSuccess: () => {
      useAuthStore.getState().clear();
      // Not before the deletion, because the server may refuse it.
      void forgetPushSubscription();
      navigate('/auth');
    },
  });
};
