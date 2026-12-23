import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangle, GripVertical, X } from 'lucide-react';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { itemPlaceholder } from '../../utils/images';
import type { Photo } from './listingFormValues';

interface PhotoTileProps {
  photo: Photo;
  /** Number of the photo, starting from 1. */
  position: number;
  onRemove: () => void;
}

export const PhotoTile = ({ photo, position, onRemove }: PhotoTileProps) => {
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false);
  const fileUrl = useObjectUrl('file' in photo ? photo.file : null);
  const url = 'file' in photo ? fileUrl : (photo.url ?? itemPlaceholder);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: photo.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative aspect-square rounded-lg overflow-hidden group ${
        isDragging ? 'z-10 opacity-80 shadow-xl ring-2 ring-purple-500' : 'shadow-md border border-gray-200'
      }`}
    >
      <img src={url ?? undefined} alt={`Photo ${position}`} className="w-full h-full object-cover" />
      {isConfirmingRemoval ? (
        <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2 p-2 text-xs text-white">
          <AlertTriangle className="w-6 h-6 text-yellow-400" />
          <p className="font-medium">Delete this photo?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsConfirmingRemoval(false)}
              className="px-2.5 py-1.5 bg-gray-500 hover:bg-gray-600 rounded"
            >
              Cancel
            </button>
            <button type="button" onClick={onRemove} className="px-2.5 py-1.5 bg-red hover:bg-red/90 rounded">
              Delete
            </button>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            className="absolute top-1.5 left-1.5 p-1.5 rounded-full bg-black/60 text-white cursor-grab active:cursor-grabbing touch-none select-none opacity-70 group-hover:opacity-100 transition-opacity"
            aria-label={`Move photo ${position}`}
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsConfirmingRemoval(true)}
            className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-black/60 text-white md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 transition-opacity"
            aria-label={`Delete photo ${position}`}
          >
            <X className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
};
