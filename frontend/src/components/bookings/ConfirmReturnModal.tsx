import { CheckCircle } from 'lucide-react';
import { useConfirmReturn } from '../../hooks/useBookings';
import type { Booking } from '../../types';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Modal } from '../ui/Modal';

interface ConfirmReturnModalProps {
  booking: Booking;
  onClose: () => void;
}

export const ConfirmReturnModal = ({ booking, onClose }: ConfirmReturnModalProps) => {
  const confirmReturn = useConfirmReturn();
  return (
    <Modal isOpen onClose={onClose} title="Confirm the return">
      <div className="space-y-5">
        <div className="flex items-start gap-3 p-4 bg-green-50 rounded-lg text-green-800 border border-green-200">
          <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
          <p className="font-medium">
            Has {booking.requester_details.first_name} returned “{booking.item_details.name}”?
          </p>
        </div>

        <ErrorMessage error={confirmReturn.error} />

        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="outline" fullWidth onClick={onClose} disabled={confirmReturn.isPending}>
            Not yet
          </Button>
          <Button
            fullWidth
            loading={confirmReturn.isPending}
            onClick={() => confirmReturn.mutate(booking.id, { onSuccess: onClose })}
          >
            Yes, it's back
          </Button>
        </div>
      </div>
    </Modal>
  );
};
