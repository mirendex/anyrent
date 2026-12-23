import { useState } from 'react';
import {
  addDays,
  differenceInCalendarDays,
  isSameDay,
  isWithinInterval,
  nextSaturday,
  startOfToday,
} from 'date-fns';
import { Info, Trash2, X } from 'lucide-react';
import { getRangeShape } from '../../utils/calendarStyles';
import { formatDate, toApiDate, toRange, type DateRange } from '../../utils/dates';
import { formatCount } from '../../utils/pluralize';
import { MonthCalendar, type DayAppearance } from './MonthCalendar';

interface AvailabilityCalendarProps {
  ranges: DateRange[];
  onChange: (ranges: DateRange[]) => void;
  /** Only one range can be selected, a new one replaces it. */
  isSingle?: boolean;
}

const LEGEND = [
  { label: 'Selected dates', color: 'bg-purple-main' },
  { label: 'New range', color: 'bg-purple-100' },
];

function getQuickRanges(today: Date) {
  const saturday = nextSaturday(today);
  const tomorrow = addDays(today, 1);
  return [
    { label: 'Weekend', range: { start: saturday, end: addDays(saturday, 1) } },
    { label: '1 week', range: { start: tomorrow, end: addDays(today, 7) } },
    { label: '2 weeks', range: { start: tomorrow, end: addDays(today, 14) } },
    { label: '1 month', range: { start: tomorrow, end: addDays(today, 30) } },
  ];
}

/** Joins the ranges that overlap or follow each other without a gap. */
function mergeRanges(ranges: DateRange[]): DateRange[] {
  const merged: DateRange[] = [];
  for (const range of [...ranges].sort((a, b) => a.start.getTime() - b.start.getTime())) {
    const last = merged.at(-1);
    if (last && range.start <= addDays(last.end, 1)) {
      merged[merged.length - 1] = { start: last.start, end: range.end > last.end ? range.end : last.end };
    } else {
      merged.push(range);
    }
  }
  return merged;
}

const RangeLabel = ({ range: { start, end } }: { range: DateRange }) => {
  const pattern = 'EEE, MMM d';
  if (isSameDay(start, end)) return formatDate(start, pattern);
  return (
    <>
      {formatDate(start, pattern)} – {formatDate(end, pattern)}{' '}
      <span className="ml-1 text-xs font-normal text-gray-500">
        ({formatCount(differenceInCalendarDays(end, start) + 1, 'day')})
      </span>
    </>
  );
};

/** Selection of date ranges: the first click starts a range, the second one ends it. */
export const AvailabilityCalendar = ({ ranges, onChange, isSingle = false }: AvailabilityCalendarProps) => {
  const [firstDay, setFirstDay] = useState<Date | null>(null);
  const [hoveredDay, setHoveredDay] = useState<Date | null>(null);
  const preview = firstDay && toRange(firstDay, hoveredDay ?? firstDay);

  const addRange = (range: DateRange) => {
    setFirstDay(null);
    onChange(isSingle ? [range] : mergeRanges([...ranges, range]));
  };

  const handleDayClick = (day: Date) => {
    if (firstDay) {
      addRange(toRange(firstDay, day));
    } else {
      setFirstDay(day);
    }
  };

  const getDayAppearance = (day: Date): DayAppearance => {
    if (preview && isWithinInterval(day, preview)) {
      return { className: `bg-purple-100 text-purple-800 ${getRangeShape(day, preview)}` };
    }
    const selected = ranges.find(range => isWithinInterval(day, range));
    if (selected) return { className: `bg-purple-main text-white ${getRangeShape(day, selected)}` };
    return { className: 'hover:bg-gray-100 rounded-full' };
  };

  return (
    <div className="select-none">
      <h3 className="text-sm font-medium mb-3 text-gray-700">Quick select</h3>
      <div className="flex flex-wrap gap-2 mb-5">
        {getQuickRanges(startOfToday()).map(({ label, range }) => (
          <button
            key={label}
            type="button"
            onClick={() => addRange(range)}
            className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-purple-300 transition-colors"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <MonthCalendar
          getDayAppearance={getDayAppearance}
          onDayClick={handleDayClick}
          onDayHover={setHoveredDay}
        />
        <div className="mt-4 flex flex-wrap gap-4 pt-4 border-t border-gray-100 text-sm text-gray-600">
          {LEGEND.map(({ label, color }) => (
            <div key={label} className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full ${color}`} />
              {label}
            </div>
          ))}
        </div>
      </div>

      {firstDay && (
        <div className="mt-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800 flex items-center gap-2">
          <Info size={16} />
          <p>Now choose the last day</p>
        </div>
      )}

      {ranges.length > 0 && (
        <div className="mt-6 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-base font-medium text-gray-800">Selected dates</h3>
            <button
              type="button"
              onClick={() => {
                setFirstDay(null);
                onChange([]);
              }}
              className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 px-2 py-1 rounded hover:bg-red-50 transition-colors"
            >
              <Trash2 size={14} />
              Clear all
            </button>
          </div>
          <ul className="space-y-2">
            {ranges.map(range => (
              <li
                key={toApiDate(range.start)}
                className="flex items-center justify-between bg-gray-50 p-3 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <span className="text-sm font-medium text-gray-700">
                  <RangeLabel range={range} />
                </span>
                <button
                  type="button"
                  onClick={() => onChange(ranges.filter(other => other !== range))}
                  className="text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-white transition-colors"
                  aria-label="Delete period"
                >
                  <X size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
