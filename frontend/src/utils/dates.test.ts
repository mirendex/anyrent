import { describe, expect, it } from 'vitest';
import { fromApiRange, hasOverlap, isInRanges, toApiRange } from './dates';

const range = (start: string, end: string) => fromApiRange({ start_date: start, end_date: end });

describe('date ranges', () => {
  it('survive the way to the API and back', () => {
    const apiRange = { start_date: '2027-01-31', end_date: '2027-02-02' };
    expect(toApiRange(fromApiRange(apiRange))).toEqual(apiRange);
  });

  it('include both ends', () => {
    const ranges = [range('2027-01-10', '2027-01-12')];
    expect(isInRanges(new Date(2027, 0, 12), ranges)).toBe(true);
    expect(isInRanges(new Date(2027, 0, 13), ranges)).toBe(false);
    expect(hasOverlap(range('2027-01-12', '2027-01-15'), ranges)).toBe(true);
    expect(hasOverlap(range('2027-01-13', '2027-01-15'), ranges)).toBe(false);
  });
});
