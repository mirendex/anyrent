import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useUpdateBookingStatus } from '../../hooks/useBookings';
import type { Booking } from '../../types';
import { formatDate } from '../../utils/dates';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

const TEXTS = {
  reject: {
    title: 'Decline the request',
    question: 'Do you want to decline this request?',
    reasonLabel: 'Reason (optional)',
    dismiss: 'Go back',
    confirm: 'Decline',
  },
  cancelRequest: {
    title: 'Cancel the request',
    question: 'Do you want to cancel this request?',
    reasonLabel: 'Reason (optional)',
    dismiss: 'Keep request',
    confirm: 'Cancel request',
  },
  cancelBooking: {
    title: 'Cancel the booking',
    question: 'Do you want to cancel this booking?',
    reasonLabel: 'Reason (optional)',
    dismiss: 'Keep booking',
    confirm: 'Cancel booking',
  },
};

interface EndBookingModalProps {
  booking: Booking;
  /** The owner rejects a request, in other cases the booking is cancelled. */
  status: 'rejected' | 'cancelled';
  onClose: () => void;
}

/** Asks for a confirmation and an optional reason before a booking is rejected or cancelled. */
export const EndBookingModal = ({ booking, status, onClose }: EndBookingModalProps) => {
  const [reason, setReason] = useState('');
  const updateStatus = useUpdateBookingStatus();
  const isRequest = booking.status === 'pending';
  const texts = TEXTS[status === 'rejected' ? 'reject' : isRequest ? 'cancelRequest' : 'cancelBooking'];

  return (
    <Modal isOpen onClose={onClose} title={texts.title}>
      <div className="space-y-5">
        <div className="flex items-start gap-3 p-4 bg-yellow-50 rounded-lg text-yellow-800 border border-yellow-200">
          <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="text-base font-medium mb-1">{texts.question}</p>
            <p>
              Item: <strong>{booking.item_details.name}</strong>
            </p>
            <p>
              Dates:{' '}
              <strong>
                {formatDate(booking.start_date, 'MMM d')} – {formatDate(booking.end_date, 'MMM d, yyyy')}
              </strong>
            </p>
            <p className="mt-2">This can't be undone.</p>
          </div>
        </div>

        <div>
          <Input
            label={texts.reasonLabel}
            placeholder="For example: my plans have changed"
            value={reason}
            onChange={event => setReason(event.target.value)}
            maxLength={500}
          />
          <p className="text-xs text-gray-500 mt-1">The other person will see this.</p>
        </div>

        <ErrorMessage error={updateStatus.error} />

        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="outline" fullWidth onClick={onClose} disabled={updateStatus.isPending}>
            {texts.dismiss}
          </Button>
          <Button
            variant="danger"
            fullWidth
            loading={updateStatus.isPending}
            onClick={() =>
              updateStatus.mutate({ id: booking.id, status, reason: reason.trim() }, { onSuccess: onClose })
            }
          >
            {texts.confirm}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
