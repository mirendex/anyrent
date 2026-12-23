import { FileText, X } from 'lucide-react';
import { useObjectUrl } from '../../hooks/useObjectUrl';

interface AttachmentPreviewProps {
  file: File;
  onRemove: () => void;
}

export const AttachmentPreview = ({ file, onRemove }: AttachmentPreviewProps) => {
  const isImage = file.type.startsWith('image/');
  const url = useObjectUrl(isImage ? file : null);
  return (
    <div className="relative flex-shrink-0 w-[70px] h-[70px] rounded-lg overflow-hidden bg-gray-100">
      {url && <img src={url} alt={file.name} className="w-full h-full object-cover" />}
      {!isImage && (
        <div className="h-full flex flex-col items-center justify-center gap-1 p-1 text-gray-500">
          <FileText className="w-7 h-7" />
          <span className="w-full text-center text-[10px] truncate">{file.name}</span>
        </div>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full"
        aria-label={`Remove ${file.name}`}
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};
