import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../../stores/authStore';
import type { Booking, Item } from '../../types';
import { toApiDate } from '../../utils/dates';
import { formatPrice } from '../../utils/rentalPrice';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ActiveBookingControls } from './ActiveBookingControls';
import { BookingPanel } from './BookingPanel';

function getAvailabilityText(item: Item, activeBooking: Booking | undefined): string {
  if (activeBooking?.status === 'pending') return "You've sent a request";
  if (activeBooking) return 'You have booked this item';
  const today = toApiDate(new Date());
  const hasBusyDays = [...item.owner_unavailable_periods, ...item.booking_requests_info].some(
    period => period.end_date >= today,
  );
  return hasBusyDays ? 'Check available dates' : 'Available any day';
}

interface MobileBookingBarProps {
  item: Item;
  activeBooking: Booking | undefined;
}

/** Price and the main action at the bottom of the screen, above the tab bar. */
export const MobileBookingBar = ({ item, activeBooking }: MobileBookingBarProps) => {
  const user = useCurrentUser();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const isOwner = item.owner === user?.id;

  return (
    <>
      <div className="fixed bottom-14 left-0 right-0 z-50 flex items-center justify-between gap-3 rounded-t-[30px] border-t bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg">
        <div>
          <p className="font-bold text-purple-main">{formatPrice(item.price_per_day)} / day</p>
          {!isOwner && item.is_published && (
            <p className="text-xs text-gray-500">{getAvailabilityText(item, activeBooking)}</p>
          )}
        </div>
        {isOwner ? (
          <Link
            to={`/edit/${item.id}`}
            className="rounded-full border-2 border-purple-main px-4 py-1.5 text-sm font-medium text-purple-main"
          >
            Edit
          </Link>
        ) : activeBooking ? (
          <ActiveBookingControls booking={activeBooking} size="sm" />
        ) : (
          item.is_published && (
            <Button size="sm" onClick={() => setIsCalendarOpen(true)}>
              Choose dates
            </Button>
          )
        )}
      </div>

      <Modal isOpen={isCalendarOpen} onClose={() => setIsCalendarOpen(false)} title="Choose dates">
        <BookingPanel item={item} activeBooking={activeBooking} onBooked={() => setIsCalendarOpen(false)} />
      </Modal>
    </>
  );
};
