import type { Item } from '../../types';
import { ItemThumbnail } from '../ui/ItemThumbnail';

export const ChatItemPhoto = ({ item }: { item: Item | null }) => (
  <div className="relative flex-shrink-0">
    <ItemThumbnail item={item} className="w-14 h-14 rounded-lg shadow-sm" />
    {item && !item.is_published && (
      <span className="absolute -bottom-1 -right-1 bg-gray-500 text-white text-[9px] px-1 py-0.5 rounded font-medium">
        Not available
      </span>
    )}
  </div>
);
