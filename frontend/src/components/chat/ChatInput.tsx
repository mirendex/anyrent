import { useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import { Paperclip, Send } from 'lucide-react';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { compressImage } from '../../utils/images';
import { Skeleton } from '../ui/Skeleton';
import { AttachmentPreview } from './AttachmentPreview';

// The same limits as in backend/core/validators.py and backend/messaging/models.py.
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
const MAX_IMAGE_SIZE_MB = 10;
const MAX_PDF_SIZE_MB = 15;
const MAX_MESSAGE_LENGTH = 5000;

const BORDER_HEIGHT = 4;
const ICON_BUTTON =
  'w-[42px] h-[42px] flex-shrink-0 flex items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:text-content-dop';

function getFileError({ name, type, size }: File): string | null {
  if (!ACCEPTED_TYPES.includes(type)) return `${name}: only JPEG, PNG, WebP, GIF and PDF files can be sent.`;
  const maxSize = type === 'application/pdf' ? MAX_PDF_SIZE_MB : MAX_IMAGE_SIZE_MB;
  if (size > maxSize * 1024 * 1024) return `${name}: the file is larger than ${maxSize} MB.`;
  return null;
}

interface ChatInputProps {
  onSend: (text: string, files: File[]) => void;
  /** Explains why the user cannot write here. */
  disabledReason?: string;
}

export const ChatInput = ({ onSend, disabledReason }: ChatInputProps) => {
  const isMobile = useIsMobile();
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDisabled = !!disabledReason;
  const canSend = !isDisabled && !isProcessing && (text.trim() !== '' || files.length > 0);

  // The field grows together with the text, up to max-h.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight + BORDER_HEIGHT}px`;
  }, [text]);

  const handleSend = () => {
    if (!canSend) return;
    onSend(text, files);
    setText('');
    setFiles([]);
    setFileError(null);
  };

  const handleFilesChange = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const selected = [...(target.files ?? [])];
    // Otherwise the same file could not be selected again.
    target.value = '';
    setIsProcessing(true);
    const prepared = await Promise.all(
      selected.map(file => (file.type.startsWith('image/') ? compressImage(file) : file)),
    );
    setIsProcessing(false);
    setFileError(prepared.map(getFileError).find(Boolean) ?? null);
    setFiles(current => [...current, ...prepared.filter(file => !getFileError(file))]);
  };

  return (
    <div className="flex-shrink-0 px-3 pt-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:p-4 border-t border-gray-200 bg-white">
      {fileError && (
        <p role="alert" className="mb-2 text-sm text-red">
          {fileError}
        </p>
      )}
      {(files.length > 0 || isProcessing) && (
        <div className="flex gap-2 overflow-x-auto mb-3">
          {files.map((file, index) => (
            <AttachmentPreview
              key={`${file.name}-${index}`}
              file={file}
              onRemove={() => setFiles(files.filter(other => other !== file))}
            />
          ))}
          {isProcessing && <Skeleton width="70px" height="70px" className="flex-shrink-0" />}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isDisabled || isProcessing}
          className={`${ICON_BUTTON} text-content-dop enabled:hover:bg-lightMain enabled:hover:text-purple-main`}
          aria-label="Attach a photo or a PDF"
        >
          <Paperclip size={22} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join()}
          onChange={handleFilesChange}
          className="hidden"
        />
        <textarea
          ref={textareaRef}
          value={text}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => {
            // On phones Enter adds a line. While composing (e.g. Chinese) it confirms the typed characters.
            if (event.key === 'Enter' && !event.shiftKey && !isMobile && !event.nativeEvent.isComposing) {
              event.preventDefault();
              handleSend();
            }
          }}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={isDisabled}
          placeholder={disabledReason ?? (files.length > 0 ? 'Add a caption' : 'Write a message')}
          aria-label="Message"
          className="flex-1 min-w-0 max-h-[126px] px-6 py-2.5 leading-[22px] rounded-3xl border-2 border-lightSecondary focus:border-purple-main outline-none text-content-main placeholder:text-content-dop resize-none disabled:bg-gray-50"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          className={`${ICON_BUTTON} text-purple-main enabled:hover:bg-lightMain`}
          aria-label="Send message"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
