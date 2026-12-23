import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';

/** Opens a page with the HTML that has the given canonical address. */
async function openPage(path: string, canonicalPath: string | null) {
  window.history.replaceState(null, '', path);
  document.title = 'Server';
  document.head.innerHTML += canonicalPath
    ? `<link rel="canonical" href="${window.location.origin}${canonicalPath}">`
    : '';
  // The module remembers the first page of the visit.
  vi.resetModules();
  const { usePageMeta } = await import('./usePageMeta');
  renderHook(() => usePageMeta({ title: 'Client', description: '' }), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>,
  });
  return document.title;
}

beforeEach(() => {
  document.head.innerHTML = '';
});

it.each([
  ['keeps the tags written by the server', '/product/5?from=chat', '/product/5/', 'Server'],
  ['replaces the tags of another page', '/product/5', '/product/6/', 'Client'],
  ['fills in the page without tags', '/product/5', null, 'Client'],
])('%s', async (_name, path, canonicalPath, title) => {
  expect(await openPage(path, canonicalPath)).toBe(title);
});
