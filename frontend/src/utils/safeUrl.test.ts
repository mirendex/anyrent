import { expect, it } from 'vitest';
import { toSafeInternalPath } from './safeUrl';

const ORIGIN = 'https://anyrent.test';

it.each([
  ['/messages/5?tab=1#last', '/messages/5?tab=1#last'],
  [`${ORIGIN}/support`, '/support'],
  ['https://evil.test/', null],
  ['//evil.test/', null],
  ['/.//evil.test/x', null],
  ['javascript:alert(1)', null],
  ['', null],
  [undefined, null],
])('toSafeInternalPath(%s) is %s', (url, expected) => {
  expect(toSafeInternalPath(url, ORIGIN)).toBe(expected);
});
