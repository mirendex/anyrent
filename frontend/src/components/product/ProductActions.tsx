import { useState } from 'react';
import { Check, Heart, Share2 } from 'lucide-react';
import { useWishlistToggle } from '../../hooks/useWishlist';
import type { Item } from '../../types';

const BUTTON = 'p-2 rounded-full hover:bg-gray-100 transition-colors';

/** "Share" and "add to favorites" buttons. */
export const ProductActions = ({ item }: { item: Item }) => {
  const { isInWishlist, toggle, isPending } = useWishlistToggle(item.id);
  const [isLinkCopied, setIsLinkCopied] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: item.name,
          text: `Look what I found on AnyRent: ${item.name}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setIsLinkCopied(true);
        setTimeout(() => setIsLinkCopied(false), 2000);
      }
    } catch {
      // The user closed the system dialog or did not give access to the clipboard.
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleShare}
        className={`${BUTTON} ${isLinkCopied ? 'text-green-main' : 'text-gray-500 hover:text-gray-800'}`}
        aria-label={isLinkCopied ? 'Link copied' : 'Share'}
        title={isLinkCopied ? 'Link copied' : 'Share'}
      >
        {isLinkCopied ? <Check size={22} /> : <Share2 size={22} />}
      </button>
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        className={`${BUTTON} ${isPending ? 'animate-pulse' : ''} ${
          isInWishlist ? 'text-red' : 'text-gray-500 hover:text-red'
        }`}
        aria-label={isInWishlist ? 'Remove from favorites' : 'Add to favorites'}
      >
        <Heart size={22} className={isInWishlist ? 'fill-current' : ''} />
      </button>
    </div>
  );
};
