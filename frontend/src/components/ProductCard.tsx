import { Link } from 'react-router-dom';
import { Archive, Heart } from 'lucide-react';
import { useWishlistToggle } from '../hooks/useWishlist';
import type { Item } from '../types';
import { formatPrice } from '../utils/rentalPrice';
import { ItemThumbnail } from './ui/ItemThumbnail';

const WishlistButton = ({ itemId, isHidden }: { itemId: number; isHidden: boolean }) => {
  const { isInWishlist, toggle, isPending } = useWishlistToggle(itemId);
  // A hidden listing can only be removed from the favorites.
  if (isHidden && !isInWishlist) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-label={isInWishlist ? 'Remove from favorites' : 'Add to favorites'}
      className={`absolute top-2 right-2 z-20 p-1.5 bg-white/80 hover:bg-white rounded-full shadow transition-all duration-200
        md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100
        disabled:animate-pulse disabled:cursor-wait
        ${isInWishlist ? 'text-red' : 'text-gray-400 hover:text-red'}`}
    >
      <Heart className={`w-5 h-5 ${isInWishlist ? 'fill-current' : ''}`} />
    </button>
  );
};

export const ProductCard = ({ item }: { item: Item }) => {
  const isHidden = !item.is_published;
  const content = (
    <>
      <div className="relative aspect-[6/7] overflow-hidden rounded-2xl bg-gray-100">
        <ItemThumbnail
          item={item}
          className={`w-full h-full transition-transform duration-300 ${isHidden ? '' : 'group-hover:scale-105'}`}
        />
        {isHidden && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-black/10 flex flex-col items-center justify-center p-2">
            <Archive className="w-8 h-8 text-white/80 mb-2" />
            <span className="text-white/90 text-sm font-medium">Not available</span>
          </div>
        )}
      </div>
      {/* The price stays at the bottom, on one line with the cards in the same row. */}
      <div className="flex flex-1 flex-col px-2.5 py-2 md:py-2.5">
        <h3 className="text-sm font-medium line-clamp-2 mb-1 md:mb-1.5">{item.name}</h3>
        <p className="mt-auto text-sm font-bold text-purple-main">{formatPrice(item.price_per_day)} / day</p>
        <p className="text-xs text-gray-500 mt-0.5 md:mt-1">
          {item.city.name}
          {item.district && `, ${item.district.name}`}
        </p>
      </div>
    </>
  );

  return (
    <article
      className={`group relative flex flex-col bg-white rounded-2xl overflow-hidden shadow hover:shadow-md transition-all duration-200 ${
        isHidden ? 'opacity-70' : ''
      }`}
    >
      {isHidden ? (
        content
      ) : (
        <Link to={`/product/${item.id}`} className="flex flex-1 flex-col">
          {content}
        </Link>
      )}
      <WishlistButton itemId={item.id} isHidden={isHidden} />
    </article>
  );
};
