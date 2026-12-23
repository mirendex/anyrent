import { useState } from 'react';
import type { Booking } from '../../types';
import { getBookingActions } from '../bookings/bookingRules';
import { EndBookingModal } from '../bookings/EndBookingModal';
import { Button } from '../ui/Button';

interface ActiveBookingControlsProps {
  /** Request or booking of the current user for the opened listing. */
  booking: Booking;
  size?: 'sm' | 'md';
}

export const ActiveBookingControls = ({ booking, size = 'md' }: ActiveBookingControlsProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!getBookingActions(booking, booking.requester).canCancel) {
    return (
      <div className="text-center py-2 px-4 rounded-full bg-green-100 text-green-700 font-medium text-sm">
        Booked by you
      </div>
    );
  }
  return (
    <>
      <Button size={size} variant="outline" onClick={() => setIsModalOpen(true)}>
        {booking.status === 'pending' ? 'Cancel request' : 'Cancel booking'}
      </Button>
      {isModalOpen && (
        <EndBookingModal booking={booking} status="cancelled" onClose={() => setIsModalOpen(false)} />
      )}
    </>
  );
};
