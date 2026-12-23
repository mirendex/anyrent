import { expect, it } from 'vitest';
import { formatCount } from './pluralize';

it.each([
  [0, '0 reviews'],
  [1, '1 review'],
  [2, '2 reviews'],
  [1200, '1,200 reviews'],
])('formats %d with a noun', (count, expected) => {
  expect(formatCount(count, 'review')).toBe(expected);
});
