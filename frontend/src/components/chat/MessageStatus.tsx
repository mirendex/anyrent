import { AlertCircle, Check, CheckCheck, Clock } from 'lucide-react';

const STATUSES = {
  sending: { icon: Clock, label: 'Sending' },
  failed: { icon: AlertCircle, label: 'Not sent' },
  sent: { icon: Check, label: 'Sent' },
  read: { icon: CheckCheck, label: 'Read' },
};

export type MessageStatusType = keyof typeof STATUSES;

export const MessageStatus = ({ status }: { status: MessageStatusType }) => {
  const { icon: Icon, label } = STATUSES[status];
  return <Icon className="w-3 h-3" role="img" aria-label={label} />;
};
