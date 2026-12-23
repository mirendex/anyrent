import { useState } from 'react';
import { Calendar, X } from 'lucide-react';
import { formatDate, type DateRange } from '../../utils/dates';
import { AvailabilityCalendar } from '../ui/AvailabilityCalendar';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface AvailabilityFilterProps {
  value: DateRange | null;
  onChange: (range: DateRange | null) => void;
}

export const AvailabilityFilter = ({ value, onChange }: AvailabilityFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | null>(null);

  const open = () => {
    setDraft(value);
    setIsOpen(true);
  };
  const apply = (range: DateRange | null) => {
    onChange(range);
    setIsOpen(false);
  };

  return (
    <div>
      <h3 className="text-sm font-medium mb-2">Available dates</h3>
      <div className="relative">
        <button
          type="button"
          onClick={open}
          className="w-full h-[46px] pl-3 pr-10 flex items-center gap-2 border-2 border-gray-300 rounded-full text-left hover:border-purple-main transition-colors"
        >
          <Calendar className="w-5 h-5 text-gray-400 flex-shrink-0" />
          <span className="truncate">
            {value ? `${formatDate(value.start, 'MMM d')} – ${formatDate(value.end, 'MMM d')}` : 'Any dates'}
          </span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-red hover:bg-gray-100 rounded-full"
            aria-label="Clear dates"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Choose dates">
        <AvailabilityCalendar
          ranges={draft ? [draft] : []}
          onChange={([range]) => setDraft(range ?? null)}
          isSingle
        />
        <div className="mt-6 flex gap-3 pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => apply(null)} fullWidth>
            Clear
          </Button>
          <Button onClick={() => apply(draft)} fullWidth>
            Apply
          </Button>
        </div>
      </Modal>
    </div>
  );
};
