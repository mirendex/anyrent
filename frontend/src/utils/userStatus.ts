import { differenceInMinutes, isSameYear, isToday, isYesterday, parseISO } from 'date-fns';
import { formatDate } from './dates';
import { formatCount } from './pluralize';

const ONLINE_MINUTES = 5;

/** The server updates `last_seen` at most once in five minutes, so it cannot be more precise. */
export function getUserStatus(lastSeen: string | null): { text: string; isOnline: boolean } {
  if (!lastSeen) return { text: 'offline', isOnline: false };

  const date = parseISO(lastSeen);
  const minutes = differenceInMinutes(new Date(), date);
  if (minutes < ONLINE_MINUTES) return { text: 'online', isOnline: true };

  const hours = Math.floor(minutes / 60);
  let text: string;
  if (minutes < 60) {
    text = `last seen ${formatCount(minutes, 'minute')} ago`;
  } else if (hours < 4) {
    text = `last seen ${formatCount(hours, 'hour')} ago`;
  } else if (isToday(date)) {
    text = `last seen today at ${formatDate(date, 'h:mm a')}`;
  } else if (isYesterday(date)) {
    text = `last seen yesterday at ${formatDate(date, 'h:mm a')}`;
  } else {
    text = `last seen ${formatDate(date, isSameYear(date, new Date()) ? 'MMM d' : 'MMM d, yyyy')}`;
  }
  return { text, isOnline: false };
}
