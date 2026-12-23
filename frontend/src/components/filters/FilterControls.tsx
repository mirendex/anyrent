import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ItemFilters } from '../../hooks/useItems';
import { fromApiRange, toApiRange } from '../../utils/dates';
import { AvailabilityFilter } from './AvailabilityFilter';
import { PriceRangeFilter } from './PriceRangeFilter';

const DEFAULT_ORDERING = '-created_at';

interface FilterControlsProps {
  filters: ItemFilters;
  onChange: (changes: Partial<ItemFilters>) => void;
}

export const FilterControls = ({ filters, onChange }: FilterControlsProps) => {
  const orderingId = useId();
  const { search, ordering, start_date, end_date } = filters;

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor={orderingId} className="block text-sm font-medium text-gray-700 mb-1.5">
          Sort by
        </label>
        <div className="relative">
          <select
            id={orderingId}
            value={ordering ?? (search ? '' : DEFAULT_ORDERING)}
            onChange={event => onChange({ ordering: event.target.value || undefined })}
            className="w-full h-[46px] pl-4 pr-10 border-2 border-gray-200 rounded-full focus:border-purple-main focus:outline-none appearance-none bg-white cursor-pointer text-gray-700 hover:border-gray-300 transition-colors"
          >
            {search && <option value="">Relevance</option>}
            <option value={DEFAULT_ORDERING}>Newest first</option>
            <option value="price_per_day">Lowest price</option>
            <option value="-price_per_day">Highest price</option>
            <option value="-views">Most viewed</option>
          </select>
          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        </div>
      </div>

      <hr className="border-gray-100" />

      <AvailabilityFilter
        value={start_date && end_date ? fromApiRange({ start_date, end_date }) : null}
        onChange={range =>
          onChange(range ? toApiRange(range) : { start_date: undefined, end_date: undefined })
        }
      />

      <hr className="border-gray-100" />

      <PriceRangeFilter min={filters.min_price} max={filters.max_price} onChange={onChange} />
    </div>
  );
};
