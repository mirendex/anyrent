import { formatDate } from '../../utils/dates';
import { MessageFile, MessageImage } from './MessageAttachment';
import { MessageStatus, type MessageStatusType } from './MessageStatus';

interface MessageAttachment {
  url: string;
  name: string;
  isImage: boolean;
}

interface MessageBubbleProps {
  text: string;
  createdAt: string;
  isOwn: boolean;
  /** Shown only for own messages. */
  status: MessageStatusType;
  attachment: MessageAttachment | null;
}

export const MessageBubble = ({ text, createdAt, isOwn, status, attachment }: MessageBubbleProps) => {
  // Without a caption the time is drawn over the photo.
  const isPhotoOnly = attachment?.isImage && !text;
  const timeColor = isOwn ? 'text-white/90' : 'text-content-dop';

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`relative w-fit rounded-2xl overflow-hidden
          ${isOwn ? 'bg-purple-main text-white' : 'bg-lightMain text-content-main'}
          ${attachment ? 'max-w-xs md:max-w-sm' : 'max-w-[80%]'}
          ${attachment && !isPhotoOnly && !text ? 'pb-7' : ''}`}
      >
        {attachment &&
          (attachment.isImage ? (
            // The key gives a renewed link another chance after the old one has expired.
            <MessageImage key={attachment.url} url={attachment.url} />
          ) : (
            <MessageFile url={attachment.url} name={attachment.name} />
          ))}
        {text && (
          <p className="px-3 py-2 whitespace-pre-wrap break-words">
            {text}
            {/* Keeps the last line from running under the time. */}
            <span className={`inline-block ${isOwn ? 'w-20' : 'w-16'}`} />
          </p>
        )}
        <div
          className={`absolute bottom-1.5 right-3 flex items-center gap-1 text-xs pointer-events-none
            ${isPhotoOnly ? 'px-1.5 py-0.5 rounded-full bg-black/50 text-white/90' : timeColor}`}
        >
          {formatDate(createdAt, 'h:mm a')}
          {isOwn && <MessageStatus status={status} />}
        </div>
      </div>
    </div>
  );
};
