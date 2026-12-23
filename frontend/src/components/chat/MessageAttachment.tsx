import { useState } from 'react';
import { AlertCircle, FileText } from 'lucide-react';
import { FullscreenGallery } from '../product/FullscreenGallery';

/** Photo that opens in full screen. */
export const MessageImage = ({ url }: { url: string }) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [isOpen, setIsOpen] = useState(false);

  if (status === 'failed') {
    return (
      <div className="flex flex-col items-center justify-center gap-2 h-32 w-48 p-4 text-xs">
        <AlertCircle className="w-8 h-8" />
        Couldn't load the file
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="block p-0.5"
        aria-label="Open the photo"
      >
        <img
          src={url}
          alt="Attachment"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
          className={`block rounded-[0.875rem] object-cover max-h-[42vh] md:max-h-[60vh] ${
            status === 'loading' ? 'w-64 h-48 bg-lightSecondary animate-pulse' : 'w-full'
          }`}
        />
      </button>
      {isOpen && <FullscreenGallery images={[url]} initialIndex={0} onClose={() => setIsOpen(false)} />}
    </>
  );
};

export const MessageFile = ({ url, name }: { url: string; name: string }) => (
  <a
    href={url}
    download={name}
    target="_blank"
    rel="noreferrer"
    className="flex items-center gap-2 px-3 pt-3 text-sm font-medium hover:underline"
  >
    <FileText className="w-8 h-8 flex-shrink-0" />
    <span className="break-all">{name}</span>
  </a>
);
