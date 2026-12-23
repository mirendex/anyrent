import { useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfToday,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, getLastBookingDay, toApiDate } from '../../utils/dates';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export interface DayAppearance {
  isDisabled?: boolean;
  /** Tooltip, e.g. the reason why the day is not available. */
  title?: string;
  className?: string;
}

interface MonthCalendarProps {
  getDayAppearance: (day: Date) => DayAppearance;
  onDayClick: (day: Date) => void;
  /** Called with null when the pointer leaves the calendar. */
  onDayHover?: (day: Date | null) => void;
}

/** One month with navigation. Only the days that can be booked are enabled, see also `getDayAppearance`. */
export const MonthCalendar = ({ getDayAppearance, onDayClick, onDayHover }: MonthCalendarProps) => {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const today = startOfToday();
  const lastDay = getLastBookingDay();
  // Whole weeks: a range that goes on in the next month is not cut off.
  const days = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) });

  return (
    <div onMouseLeave={() => onDayHover?.(null)}>
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, -1))}
          disabled={isSameMonth(month, today)}
          className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-medium">{formatDate(month, 'LLLL yyyy')}</span>
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={isSameMonth(month, lastDay)}
          className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label="Next month"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
        {WEEKDAYS.map(weekday => (
          <div key={weekday} className="py-1 text-xs font-medium text-content-dop">
            {weekday}
          </div>
        ))}
        {days.map(day => {
          const isOutOfBounds = day < today || day > lastDay;
          const {
            isDisabled = false,
            title,
            className = '',
          } = isOutOfBounds ? { isDisabled: true, className: 'text-gray-400' } : getDayAppearance(day);
          return (
            <button
              key={toApiDate(day)}
              type="button"
              disabled={isDisabled}
              title={title}
              aria-label={formatDate(day, 'MMMM d, yyyy')}
              onClick={() => onDayClick(day)}
              onMouseEnter={() => onDayHover?.(day)}
              className={`h-11 transition-colors disabled:cursor-not-allowed ${
                isToday(day) ? 'font-bold' : ''
              } ${className}`}
            >
              <span className={isSameMonth(day, month) ? '' : 'opacity-70'}>{day.getDate()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
