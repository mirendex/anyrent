import itemPlaceholder from '../assets/item-placeholder.svg';
import type { Item } from '../types';

export { itemPlaceholder };

/** The most photos a listing can have, `MAX_IMAGES_PER_ITEM` on the backend. */
export const MAX_PHOTOS = 20;

/** The main photo of a listing, or a placeholder. */
export const getItemThumbnail = (item: Pick<Item, 'images'> | null | undefined) =>
  item?.images[0]?.thumbnail_url ?? itemPlaceholder;

const MAX_SIDE = 1920;
const JPEG_QUALITY = 0.8;
/** Smaller photos are sent as they are. */
const MIN_SIZE_TO_COMPRESS = 500 * 1024;

async function compress(file: File): Promise<File> {
  if (file.size < MIN_SIZE_TO_COMPRESS) return file;
  try {
    const photo = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(photo.width * scale);
    canvas.height = Math.round(photo.height * scale);

    const context = canvas.getContext('2d')!;
    // JPEG has no transparency, without the background it would become black.
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    photo.close();

    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: blob.type });
  } catch {
    // The browser cannot open this format. The server checks the file anyway.
    return file;
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Makes a photo smaller before the upload. Returns the original file if it cannot be compressed. */
export function compressImage(file: File): Promise<File> {
  // One by one: an opened photo takes tens of megabytes, twenty at once are too much for a phone.
  const result = queue.then(() => compress(file));
  queue = result;
  return result;
}
