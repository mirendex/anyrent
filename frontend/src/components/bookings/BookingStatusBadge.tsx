import { Check, CheckCheck, Clock, TimerOff, X, XCircle, type LucideIcon } from 'lucide-react';
import type { BookingStatus } from '../../types';

const STATUSES: Record<BookingStatus, { label: string; className: string; icon: LucideIcon }> = {
  pending: { label: 'Waiting for the owner', className: 'text-yellow-800 bg-yellow-100', icon: Clock },
  approved: { label: 'Approved', className: 'text-green-dark bg-green-light/30', icon: Check },
  rejected: { label: 'Declined', className: 'text-red bg-red/10', icon: X },
  cancelled: { label: 'Canceled', className: 'text-gray-600 bg-gray-100', icon: XCircle },
  completed: { label: 'Completed', className: 'text-blue-700 bg-blue-100', icon: CheckCheck },
  expired: { label: 'Expired', className: 'text-gray-600 bg-gray-100', icon: TimerOff },
};

export const BookingStatusBadge = ({ status, isOwner }: { status: BookingStatus; isOwner: boolean }) => {
  const { label, className, icon: Icon } = STATUSES[status];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}
    >
      <Icon size={12} />
      {status === 'pending' && isOwner ? 'Waiting for you' : label}
    </span>
  );
};
