import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useCreateBooking } from '../../hooks/useBookings';
import { useCurrentUser } from '../../stores/authStore';
import type { Booking, Item } from '../../types';
import { toApiRange, type DateRange } from '../../utils/dates';
import { formatCount } from '../../utils/pluralize';
import { calculateRentalPrice, formatPrice, getMinRentalDays, getRentalDays } from '../../utils/rentalPrice';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { ActiveBookingControls } from './ActiveBookingControls';
import { RentalCalendar } from './RentalCalendar';

const PriceSummary = ({ item, range }: { item: Item; range: DateRange | null }) => {
  if (!range) {
    return <p className="text-2xl font-bold text-purple-main">{formatPrice(item.price_per_day)} / day</p>;
  }
  const days = getRentalDays(range);
  const { total, perDay } = calculateRentalPrice(item, days);
  return (
    <div className="space-y-2">
      <p className="text-2xl font-bold text-purple-main">{formatPrice(total)} total</p>
      <p className="text-sm text-gray-500">
        {perDay * days === total
          ? `${formatPrice(perDay)} × ${formatCount(days, 'day')}`
          : `${formatCount(days, 'day')}, about ${formatPrice(perDay)} per day`}
      </p>
    </div>
  );
};

const PriceList = ({ item }: { item: Item }) => {
  const discounts = [
    { days: 7, price: item.price_per_week, period: 'week' },
    { days: 30, price: item.price_per_month, period: 'month' },
  ];
  return (
    <div className="space-y-2 text-sm text-gray-600">
      <p>Price per day:</p>
      <p>
        {getMinRentalDays(item)}+ days: {formatPrice(item.price_per_day)}
      </p>
      {discounts.map(
        ({ days, price, period }) =>
          !!price && (
            <p key={days}>
              {days}+ days: {formatPrice(calculateRentalPrice(item, days).perDay)} ({formatPrice(price)} per{' '}
              {period})
            </p>
          ),
      )}
    </div>
  );
};

interface BookingPanelProps {
  item: Item;
  /** Request or booking of the current user for this listing. */
  activeBooking: Booking | undefined;
  onBooked?: () => void;
}

/** Calendar, price of the chosen dates and the button that sends a booking request. */
export const BookingPanel = ({ item, activeBooking, onBooked }: BookingPanelProps) => {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const createBooking = useCreateBooking();
  const [range, setRange] = useState<DateRange | null>(null);

  const isOwner = item.owner === user?.id;
  const canBook = item.is_published && !isOwner && !activeBooking;

  const handleRangeChange = (newRange: DateRange | null) => {
    setRange(newRange);
    createBooking.reset();
  };

  const handleSubmit = () => {
    if (!range) return;
    if (!user) {
      navigate('/auth', { state: { from: pathname } });
      return;
    }
    createBooking.mutate(
      { item: item.id, ...toApiRange(range) },
      {
        onSuccess: () => {
          setRange(null);
          onBooked?.();
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <PriceSummary item={item} range={range} />

      {activeBooking && (
        <div className="p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800 flex items-start justify-between gap-2">
          {activeBooking.status === 'pending'
            ? "You've already sent a request for this item. Cancel it if you want to choose other dates."
            : "You've already booked this item."}
          <Info size={18} className="flex-shrink-0" />
        </div>
      )}

      <RentalCalendar item={item} value={range} onChange={handleRangeChange} isReadOnly={!canBook} />
      <PriceList item={item} />
      <ErrorMessage error={createBooking.error} />

      <div className="flex flex-col gap-2">
        {isOwner && (
          <Link
            to={`/edit/${item.id}`}
            className="flex h-[46px] items-center justify-center rounded-full border-2 border-purple-main font-medium text-purple-main transition-colors hover:bg-purple-main hover:text-white"
          >
            Edit listing
          </Link>
        )}
        {activeBooking && <ActiveBookingControls booking={activeBooking} />}
        {canBook && (
          <Button fullWidth disabled={!range} loading={createBooking.isPending} onClick={handleSubmit}>
            Request to rent
          </Button>
        )}
        <p className="text-sm text-gray-500 text-center">
          Minimum rental: {formatCount(getMinRentalDays(item), 'day')}
        </p>
      </div>
    </div>
  );
};
