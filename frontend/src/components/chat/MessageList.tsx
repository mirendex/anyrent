import { Fragment, type ReactNode, type Ref } from 'react';
import { isSameDay, isToday, isYesterday, parseISO } from 'date-fns';
import type { OutgoingMessage } from '../../hooks/useChatMessages';
import { useCurrentUser } from '../../stores/authStore';
import type { Message } from '../../types';
import { formatDate } from '../../utils/dates';
import { MessageBubble } from './MessageBubble';
import { OutgoingMessageBubble } from './OutgoingMessageBubble';

function getDayLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return formatDate(date, 'MMMM d, yyyy');
}

const SavedMessage = ({ message }: { message: Message }) => {
  const user = useCurrentUser();
  const { attachment_url: url, attachment_filename: name, attachment_mime_type: type } = message;
  return (
    <MessageBubble
      text={message.content}
      createdAt={message.created_at}
      isOwn={message.sender === user?.id}
      status={message.is_read ? 'read' : 'sent'}
      attachment={url ? { url, name, isImage: type !== 'application/pdf' } : null}
    />
  );
};

interface MessageListProps {
  /** Newest first, both lists. */
  messages: Message[];
  outgoing: OutgoingMessage[];
  onRetry: (message: OutgoingMessage) => void;
  ref: Ref<HTMLDivElement>;
}

export const MessageList = ({ messages, outgoing, onRetry, ref }: MessageListProps) => {
  const rows: { key: string; date: Date; content: ReactNode }[] = [
    ...outgoing.map(message => ({
      key: message.tempId,
      date: parseISO(message.createdAt),
      content: <OutgoingMessageBubble message={message} onRetry={() => onRetry(message)} />,
    })),
    ...messages.map(message => ({
      key: String(message.id),
      date: parseISO(message.created_at),
      content: <SavedMessage message={message} />,
    })),
  ];

  return (
    // In a reversed column the scroll position starts at the newest message and stays there.
    <div
      ref={ref}
      role="log"
      className="flex-1 overflow-y-auto overscroll-contain p-4 flex flex-col-reverse gap-2"
    >
      {rows.length === 0 && (
        <p className="text-center text-gray-500 py-8">Send a message to start the conversation</p>
      )}
      {rows.map(({ key, date, content }, index) => {
        const older = rows[index + 1];
        return (
          <Fragment key={key}>
            {content}
            {(!older || !isSameDay(older.date, date)) && (
              <div className="self-center my-2 px-4 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">
                {getDayLabel(date)}
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
};
