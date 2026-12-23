import { useState, type Ref } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { ImageIcon } from 'lucide-react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { MAX_PHOTOS } from '../../utils/images';
import type { Photo } from './listingFormValues';
import { PhotoTile } from './PhotoTile';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_FILES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
};

function getRejectionMessage({ file, errors }: FileRejection) {
  const isTooLarge = errors.some(({ code }) => code === 'file-too-large');
  return `${file.name}: ${isTooLarge ? 'the photo is larger than 10 MB' : 'only JPEG, PNG, WebP and GIF photos can be used'}`;
}

const DRAG_INSTRUCTIONS =
  'Press space to pick up the photo, move it with the arrow keys and press space again.';

interface PhotoUploadProps {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  error?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Photos of a listing: adding, removing and sorting. Nothing is uploaded until the form is saved. */
export const PhotoUpload = ({ photos, onChange, error, ref }: PhotoUploadProps) => {
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleDrop = (files: File[], rejections: FileRejection[]) => {
    const freeSlots = MAX_PHOTOS - photos.length;
    if (rejections.length > 0) {
      setUploadError(getRejectionMessage(rejections[0]));
    } else {
      setUploadError(files.length > freeSlots ? `You can add up to ${MAX_PHOTOS} photos` : null);
    }
    const added = files.slice(0, freeSlots).map(file => ({ id: crypto.randomUUID(), file }));
    if (added.length > 0) onChange([...photos, ...added]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleDrop,
    accept: ACCEPTED_FILES,
    maxSize: MAX_FILE_SIZE,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const getIndex = (id: string | number) => photos.findIndex(photo => photo.id === id);
    onChange(arrayMove(photos, getIndex(active.id), getIndex(over.id)));
  };

  const message = error ?? uploadError;
  return (
    <div ref={ref} tabIndex={-1} className="outline-none">
      <p className="text-sm font-medium text-content-main mb-2">
        Photos * ({photos.length}/{MAX_PHOTOS})
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        accessibility={{ screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS } }}
      >
        <SortableContext items={photos} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {photos.map((photo, index) => (
              <PhotoTile
                key={photo.id}
                photo={photo}
                position={index + 1}
                onRemove={() => onChange(photos.filter(({ id }) => id !== photo.id))}
              />
            ))}
            {photos.length < MAX_PHOTOS && (
              <div
                {...getRootProps()}
                className={`aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center text-center transition-colors cursor-pointer p-4 ${
                  isDragActive
                    ? 'border-purple-main bg-purple-50/50'
                    : 'border-gray-300 hover:border-purple-400 hover:bg-gray-50/50'
                }`}
              >
                <input {...getInputProps({ 'aria-label': 'Upload photos' })} />
                <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                <p className="text-sm leading-tight text-gray-500 font-medium">
                  {photos.length > 0 ? 'Add a photo' : 'Upload photos'}
                </p>
              </div>
            )}
          </div>
        </SortableContext>
      </DndContext>
      {message && <p className="mt-2 text-sm text-red">{message}</p>}
      <p className="text-sm text-gray-600 mt-3 font-medium">
        The first photo is the cover. Drag photos to change their order. Up to {MAX_PHOTOS} photos.
      </p>
    </div>
  );
};
