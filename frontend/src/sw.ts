/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { APP_PATH_PATTERN } from './utils/paths';
import { toSafeInternalPath } from './utils/safeUrl';

declare const self: ServiceWorkerGlobalScope;

// Without `skipWaiting` a new version waits until all the tabs with the old one are closed. Otherwise the
// open tabs would have to be reloaded, and a form that is being filled in would be lost.
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
// Only the pages of the application. The rest, like the admin panel or the uploaded files, comes from the server.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { allowlist: [APP_PATH_PATTERN] }));

/** See `_deliver` in backend/notifications/services.py. */
interface PushPayload {
  title: string;
  body: string;
  url: string;
  icon: string;
}

self.addEventListener('push', event => {
  if (!event.data) return;
  const { title, body, url, icon }: PushPayload = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge: '/icons/notification-badge.png',
      data: { url },
    }),
  );
});

/** Never changes the page of an open tab: there may be a half-filled form in it. */
async function openPage(path: string) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const url = new URL(path, self.location.origin).href;
  const tab = windows.find(client => client.url === url);
  await (tab ? tab.focus() : self.clients.openWindow(path));
}

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(openPage(toSafeInternalPath(event.notification.data?.url, self.location.origin) ?? '/'));
});
