import { useState } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import type { Item } from '../../types';
import { getRangeShape } from '../../utils/calendarStyles';
import { fromApiRange, hasOverlap, isInRanges, toRange, type DateRange } from '../../utils/dates';
import { formatCount } from '../../utils/pluralize';
import { getMinRentalDays, getRentalDays } from '../../utils/rentalPrice';
import { MonthCalendar, type DayAppearance } from '../ui/MonthCalendar';

const LEGEND = [
  { label: 'Your dates', className: 'bg-purple-main' },
  { label: 'Requested', className: 'bg-amber-200' },
  { label: 'Booked', className: 'bg-gray-200' },
];

function getRangeError(range: DateRange, item: Item, unavailable: DateRange[]): string | null {
  const days = getRentalDays(range);
  const minDays = getMinRentalDays(item);
  if (days < minDays) return `The minimum rental is ${formatCount(minDays, 'day')}.`;
  if (item.max_rent_duration && days > item.max_rent_duration) {
    return `The maximum rental is ${formatCount(item.max_rent_duration, 'day')}.`;
  }
  return hasOverlap(range, unavailable) ? "Some of these days aren't available." : null;
}

interface RentalCalendarProps {
  item: Item;
  value: DateRange | null;
  onChange: (range: DateRange | null) => void;
  /** Only shows which days are free. */
  isReadOnly?: boolean;
}

/** Availability of a listing and the choice of rental dates. */
export const RentalCalendar = ({ item, value, onChange, isReadOnly = false }: RentalCalendarProps) => {
  const [firstDay, setFirstDay] = useState<Date | null>(null);
  const [hoveredDay, setHoveredDay] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getBookings = (status: 'pending' | 'approved') =>
    item.booking_requests_info.filter(booking => booking.status === status).map(fromApiRange);
  const blocked = item.owner_unavailable_periods.map(fromApiRange);
  const approved = getBookings('approved');
  const pending = getBookings('pending');
  const preview = firstDay && toRange(firstDay, hoveredDay ?? firstDay);

  const handleDayClick = (day: Date) => {
    if (!firstDay) {
      setFirstDay(day);
      setHoveredDay(null);
      setError(null);
      onChange(null);
      return;
    }
    const range = toRange(firstDay, day);
    const rangeError = getRangeError(range, item, [...blocked, ...approved]);
    setFirstDay(null);
    setError(rangeError);
    onChange(rangeError ? null : range);
  };

  const getDayAppearance = (day: Date): DayAppearance => {
    const findRange = (ranges: DateRange[]) => ranges.find(range => isInRanges(day, [range]));

    if (findRange(blocked)) {
      return { isDisabled: true, title: 'Blocked by the owner', className: 'text-gray-400 line-through' };
    }
    const approvedRange = findRange(approved);
    if (approvedRange) {
      const shape = getRangeShape(day, approvedRange);
      return { isDisabled: true, title: 'Booked', className: `bg-gray-200 text-gray-500 ${shape}` };
    }
    if (value && findRange([value])) {
      return { className: `bg-purple-main text-white ${getRangeShape(day, value)}` };
    }
    if (preview && findRange([preview])) {
      return { className: `bg-purple-100 text-purple-800 ${getRangeShape(day, preview)}` };
    }
    const pendingRange = findRange(pending);
    if (pendingRange) {
      return {
        isDisabled: isReadOnly,
        title: 'Requested by someone else',
        className: `bg-amber-200 text-amber-800 ${getRangeShape(day, pendingRange)}`,
      };
    }
    return { isDisabled: isReadOnly, className: isReadOnly ? '' : 'rounded-full hover:bg-gray-100' };
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl p-4 shadow-sm border border-gray-100">
        <MonthCalendar
          getDayAppearance={getDayAppearance}
          onDayClick={handleDayClick}
          onDayHover={setHoveredDay}
        />
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 pt-4 border-t border-gray-100 text-xs text-gray-600">
          {LEGEND.map(({ label, className }) => (
            <div key={label} className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full ${className}`} />
              {label}
            </div>
          ))}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400 line-through">12</span>
            Unavailable
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} className="flex-shrink-0" />
          {error}
        </div>
      )}
      {firstDay && (
        <div className="p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800 flex items-center gap-2">
          <Info size={16} className="flex-shrink-0" />
          Now choose the last day
        </div>
      )}
    </div>
  );
};
