import type { OutgoingMessage } from '../../hooks/useChatMessages';
import { MessageBubble } from './MessageBubble';
import { useObjectUrl } from '../../hooks/useObjectUrl';

interface OutgoingMessageBubbleProps {
  message: OutgoingMessage;
  onRetry: () => void;
}

/** A message that the server has not confirmed yet. */
export const OutgoingMessageBubble = ({ message, onRetry }: OutgoingMessageBubbleProps) => {
  const { content, file, createdAt, status, error } = message;
  const url = useObjectUrl(file);
  return (
    <div className={status === 'sending' ? 'opacity-80' : ''}>
      <MessageBubble
        text={content}
        createdAt={createdAt}
        isOwn
        status={status}
        attachment={file && url ? { url, name: file.name, isImage: file.type.startsWith('image/') } : null}
      />
      {status === 'failed' && (
        <p className="mt-1 text-right text-xs text-red">
          Not sent. {error}{' '}
          <button type="button" onClick={onRetry} className="font-medium underline">
            Try again
          </button>
        </p>
      )}
    </div>
  );
};
