import { useState } from 'react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Archive, CalendarDays, Edit2, Loader2, MoreVertical, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useItemPublication } from '../../hooks/useItems';
import type { Item } from '../../types';
import { formatCount } from '../../utils/pluralize';
import { formatPrice } from '../../utils/rentalPrice';
import { ErrorMessage } from '../ui/ErrorMessage';
import { ItemThumbnail } from '../ui/ItemThumbnail';
import { BlockedDatesModal } from './BlockedDatesModal';
import { CheckNotice } from './CheckNotice';
import { ListingStatusBadge } from './ListingStatusBadge';

const MENU_ITEM_STYLE = `flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-gray-900
  data-[focus]:bg-purple-50 data-[focus]:text-purple-700`;

/** A listing of the current user with the actions on it. */
export const ListingCard = ({ item }: { item: Item }) => {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const { mutate: changePublication, isPending, error } = useItemPublication(item.id);
  // The owner can also change their mind while the listing is being checked.
  const isActive = item.is_published || !!item.check;
  const PublicationIcon = isActive ? Archive : Upload;

  return (
    <article className="relative border rounded-[30px] p-4 hover:border-purple-main transition-colors">
      <div className="flex gap-4">
        <ItemThumbnail item={item} className="w-24 h-24 md:w-36 md:h-36 flex-shrink-0 rounded-xl" />
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            {/* The pseudo-element stretches the link to the whole card. */}
            <Link
              to={`/product/${item.id}`}
              className="font-semibold text-gray-800 line-clamp-2 hover:text-purple-main transition-colors before:absolute before:inset-0"
            >
              {item.name}
            </Link>
            <Menu>
              <MenuButton
                disabled={isPending}
                className="relative -mr-1 -mt-1 p-2 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Listing actions"
              >
                {isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <MoreVertical className="w-5 h-5" />
                )}
              </MenuButton>
              <MenuItems
                anchor="bottom end"
                modal={false}
                className="z-40 w-56 p-1 rounded-xl bg-white shadow-lg ring-1 ring-black/5 outline-none"
              >
                <MenuItem>
                  <Link to={`/edit/${item.id}`} className={MENU_ITEM_STYLE}>
                    <Edit2 className="h-4 w-4" />
                    Edit
                  </Link>
                </MenuItem>
                <MenuItem>
                  <button
                    type="button"
                    onClick={() => changePublication(isActive ? 'unpublish' : 'publish')}
                    className={MENU_ITEM_STYLE}
                  >
                    <PublicationIcon className="h-4 w-4" />
                    {isActive ? 'Unpublish' : 'Publish'}
                  </button>
                </MenuItem>
                <MenuItem>
                  <button type="button" onClick={() => setIsCalendarOpen(true)} className={MENU_ITEM_STYLE}>
                    <CalendarDays className="h-4 w-4" />
                    Blocked dates
                  </button>
                </MenuItem>
              </MenuItems>
            </Menu>
          </div>
          <div className="flex items-center justify-between mt-1">
            <p className="font-semibold text-gray-800">{formatPrice(item.price_per_day)} / day</p>
            <ListingStatusBadge item={item} />
          </div>
          <p className="mt-2 text-xs text-gray-500">{formatCount(item.views, 'view')}</p>
        </div>
      </div>
      <CheckNotice item={item} withEditLink className="mt-4" />
      <ErrorMessage error={error} className="mt-4" />
      {isCalendarOpen && <BlockedDatesModal item={item} onClose={() => setIsCalendarOpen(false)} />}
    </article>
  );
};
