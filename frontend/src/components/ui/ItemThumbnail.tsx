import { getItemThumbnail, itemPlaceholder } from '../../utils/images';
import type { Item } from '../../types';

interface ItemThumbnailProps {
  /** Null when the listing no longer exists. */
  item: Pick<Item, 'images' | 'name'> | null;
  className?: string;
}

/** Main photo of a listing with a placeholder for missing and broken images. */
export const ItemThumbnail = ({ item, className = '' }: ItemThumbnailProps) => (
  <img
    src={getItemThumbnail(item)}
    alt={item?.name ?? 'Listing removed'}
    loading="lazy"
    className={`object-cover ${className}`}
    onError={event => {
      // Assigning the placeholder once more would start an endless loop if it is broken too.
      if (!event.currentTarget.src.endsWith(itemPlaceholder)) event.currentTarget.src = itemPlaceholder;
    }}
  />
);
