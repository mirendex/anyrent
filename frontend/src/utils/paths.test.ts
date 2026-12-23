import type { RouteObject } from 'react-router-dom';
import { expect, it } from 'vitest';
import { router } from '../router';
import { APP_PATH_PATTERN, isChatPath } from './paths';

const getPaths = (routes: RouteObject[]): string[] =>
  routes.flatMap(({ path, children = [] }) => [
    ...(path?.startsWith('/') ? [path] : []),
    ...getPaths(children),
  ]);

it('the service worker knows all the pages of the router', () => {
  const paths = getPaths(router.routes);
  expect(paths).toContain('/profile');
  expect(paths.filter(path => !APP_PATH_PATTERN.test(path))).toEqual([]);
});

it.each(['/admin/', '/secret-panel/', '/media/1.pdf', '/sitemap.xml', '/products'])(
  '%s comes from the server',
  path => {
    expect(APP_PATH_PATTERN.test(path)).toBe(false);
  },
);

it('the list of chats is not a chat', () => {
  expect(['/messages/5', '/support', '/profile/support'].every(isChatPath)).toBe(true);
  expect(['/messages', '/messages/', '/profile'].some(isChatPath)).toBe(false);
});
