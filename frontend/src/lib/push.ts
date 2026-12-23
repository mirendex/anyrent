import api from './api';
import { UserError } from './errors';

export const isPushSupported =
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Signing out does not wait for a slow server or push service longer than this. */
const SIGN_OUT_TIME_LIMIT = 3000;

async function getSubscription() {
  if (!isPushSupported) return undefined;
  // Not `serviceWorker.ready`: it waits forever when there is no service worker, e.g. in development.
  const registration = await navigator.serviceWorker.getRegistration();
  return registration?.pushManager.getSubscription();
}

/** The browser may still have a subscription of another account, which does not count. */
export async function isSubscribedToPush(): Promise<boolean> {
  const subscription = await getSubscription();
  if (!subscription) return false;
  const { data } = await api.get<{ endpoint: string }[]>('/webpush/subscriptions/');
  return data.some(({ endpoint }) => endpoint === subscription.endpoint);
}

export async function subscribeToPush() {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new UserError('Notifications are blocked in the browser settings.');
  }
  const { data } = await api.get<{ public_key: string }>('/webpush/vapid_key/');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: data.public_key,
  });
  await api.post('/webpush/subscriptions/', {
    endpoint: subscription.endpoint,
    ...subscription.toJSON().keys,
    browser: navigator.userAgent.slice(0, 255),
  });
}

export async function unsubscribeFromPush() {
  const subscription = await getSubscription();
  if (!subscription) return;
  // At the same time: if the server does not answer, it will find out from the next push that nobody gets it.
  await Promise.all([
    subscription.unsubscribe(),
    api.delete('/webpush/subscriptions/delete/', { data: { endpoint: subscription.endpoint } }),
  ]);
}

/** Otherwise the next user of this browser would see the notifications of the previous one. Never fails. */
export async function forgetPushSubscription() {
  if (!isPushSupported) return;
  await Promise.race([
    unsubscribeFromPush().catch(() => undefined),
    new Promise(resolve => setTimeout(resolve, SIGN_OUT_TIME_LIMIT)),
  ]);
}
