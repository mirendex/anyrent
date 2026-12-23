import {
  addYears,
  format,
  isSameYear,
  isToday,
  isWithinInterval,
  isYesterday,
  parseISO,
  startOfToday,
} from 'date-fns';
import { enUS } from 'date-fns/locale';
import type { ApiDateRange } from '../types';

/** Whole days in the local time zone, both ends included. */
export interface DateRange {
  start: Date;
  end: Date;
}

/** Dates in the calendar are local, so `toISOString` must not be used: it converts them to UTC. */
export const toApiDate = (date: Date) => format(date, 'yyyy-MM-dd');

export const fromApiRange = ({ start_date, end_date }: ApiDateRange): DateRange => ({
  start: parseISO(start_date),
  end: parseISO(end_date),
});

export const toApiRange = ({ start, end }: DateRange): ApiDateRange => ({
  start_date: toApiDate(start),
  end_date: toApiDate(end),
});

/** The range between two days, in any order. */
export const toRange = (first: Date, second: Date): DateRange =>
  first <= second ? { start: first, end: second } : { start: second, end: first };

/** The server does not accept bookings for later dates. */
export const getLastBookingDay = () => addYears(startOfToday(), 1);

export const isInRanges = (day: Date, ranges: DateRange[]) =>
  ranges.some(range => isWithinInterval(day, range));

export const hasOverlap = ({ start, end }: DateRange, ranges: DateRange[]) =>
  ranges.some(range => start <= range.end && range.start <= end);

export const formatDate = (date: Date | string, pattern: string) =>
  format(typeof date === 'string' ? parseISO(date) : date, pattern, { locale: enUS });

/** Short date for lists: "2:05 PM", "Yesterday", "May 3", "May 3, 2025". */
export function formatShortDate(isoDate: string): string {
  const date = parseISO(isoDate);
  if (isToday(date)) return formatDate(date, 'h:mm a');
  if (isYesterday(date)) return 'Yesterday';
  return formatDate(date, isSameYear(date, new Date()) ? 'MMM d' : 'MMM d, yyyy');
}

/** "Today at 2:05 PM", "Yesterday at 2:05 PM", "May 3, 2026 at 2:05 PM". */
export function formatDateTime(isoDate: string): string {
  const date = parseISO(isoDate);
  const time = formatDate(date, 'h:mm a');
  if (isToday(date)) return `Today at ${time}`;
  if (isYesterday(date)) return `Yesterday at ${time}`;
  return `${formatDate(date, 'MMM d, yyyy')} at ${time}`;
}
