import { getDay, isSameDay } from 'date-fns';
import type { DateRange } from './dates';

/** Rounds the ends, so the days of a range look like one pill. A long range is rounded at the ends of each week. */
export function getRangeShape(day: Date, { start, end }: DateRange): string {
  const isStart = isSameDay(day, start) || getDay(day) === 0;
  const isEnd = isSameDay(day, end) || getDay(day) === 6;
  if (isStart && isEnd) return 'rounded-full';
  if (isStart) return 'rounded-l-full';
  return isEnd ? 'rounded-r-full' : '';
}
