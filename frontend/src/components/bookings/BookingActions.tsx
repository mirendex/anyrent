import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CheckCheck, FileText, MessageSquare, RotateCcw, X, XCircle } from 'lucide-react';
import { useDownloadAgreement, useUpdateBookingStatus } from '../../hooks/useBookings';
import { useOpenChat } from '../../hooks/useChats';
import type { Booking } from '../../types';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { getBookingActions } from './bookingRules';
import { ConfirmReturnModal } from './ConfirmReturnModal';
import { EndBookingModal } from './EndBookingModal';

/** Buttons that change the booking, open the chat and download the agreement. */
export const BookingActions = ({ booking, userId }: { booking: Booking; userId: number }) => {
  const navigate = useNavigate();
  const approve = useUpdateBookingStatus();
  const openChat = useOpenChat();
  const downloadAgreement = useDownloadAgreement();
  const [openModal, setOpenModal] = useState<'reject' | 'cancel' | 'return' | null>(null);

  const actions = getBookingActions(booking, userId);
  const isPending = booking.status === 'pending';
  const canChat = isPending || booking.status === 'approved';
  const otherSide = booking.owner_id === userId ? booking.requester_details : booking.owner_details;
  const closeModal = () => setOpenModal(null);

  if (!canChat && !actions.canDownloadAgreement) return null;

  return (
    <div className="space-y-3">
      {/* On phones two buttons in a row, the odd one takes the whole row. */}
      <div className="flex flex-wrap gap-2 [&>button]:flex-1 [&>button]:px-3 [&>button]:basis-[calc(50%-0.25rem)] sm:[&>button]:flex-none sm:[&>button]:px-4 sm:[&>button]:basis-auto">
        {actions.canAnswer && (
          <>
            <Button
              size="sm"
              icon={Check}
              loading={approve.isPending}
              onClick={() => approve.mutate({ id: booking.id, status: 'approved' })}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="dangerSoft"
              icon={X}
              disabled={approve.isPending}
              onClick={() => setOpenModal('reject')}
            >
              Decline
            </Button>
          </>
        )}
        {actions.canConfirmReturn && (
          <Button size="sm" icon={CheckCheck} onClick={() => setOpenModal('return')}>
            Confirm return
          </Button>
        )}
        {canChat && (
          <Button
            size="sm"
            variant="outline"
            icon={MessageSquare}
            loading={openChat.isPending}
            disabled={otherSide.is_deleted}
            onClick={() =>
              openChat.mutate(
                { item: booking.item, recipient: otherSide.id },
                { onSuccess: chat => navigate(`/messages/${chat.id}`) },
              )
            }
          >
            Message
          </Button>
        )}
        {actions.canDownloadAgreement && (
          <Button
            size="sm"
            variant="outline"
            icon={FileText}
            loading={downloadAgreement.isPending}
            onClick={() => downloadAgreement.mutate(booking.id)}
          >
            Agreement
          </Button>
        )}
        {actions.canCancel && (
          <Button
            size="sm"
            variant="outline"
            icon={isPending ? RotateCcw : XCircle}
            onClick={() => setOpenModal('cancel')}
          >
            {isPending ? 'Cancel request' : 'Cancel booking'}
          </Button>
        )}
      </div>

      <ErrorMessage error={approve.error ?? openChat.error ?? downloadAgreement.error} />

      {openModal === 'reject' && <EndBookingModal booking={booking} status="rejected" onClose={closeModal} />}
      {openModal === 'cancel' && (
        <EndBookingModal booking={booking} status="cancelled" onClose={closeModal} />
      )}
      {openModal === 'return' && <ConfirmReturnModal booking={booking} onClose={closeModal} />}
    </div>
  );
};
