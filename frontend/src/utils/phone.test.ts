import { describe, expect, it } from 'vitest';
import { formatPhone } from './phone';

describe('formatPhone', () => {
  it.each([
    ['12125550101', '+1 (212) 555-0101'],
    ['+1 212-555-0101', '+1 (212) 555-0101'],
    ['12', '+1 (2'],
    ['+442071838750', '+442071838750'],
    ['+44 20 7183 8750 123456', '+442071838750123'],
    ['+', '+'],
  ])('formats %s as %s', (value, expected) => {
    expect(formatPhone(value)).toBe(expected);
  });

  it('lets the user erase the whole number', () => {
    let value = '+1 (212) 555-0101';
    for (let presses = 0; value && presses < 30; presses++) {
      value = formatPhone(value.slice(0, -1));
    }
    expect(value).toBe('');
  });
});
