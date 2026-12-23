import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Calendar } from 'lucide-react';
import type { Booking } from '../../types';
import { formatDate, fromApiRange } from '../../utils/dates';
import { formatCount } from '../../utils/pluralize';
import { formatPrice, getRentalDays } from '../../utils/rentalPrice';
import { ItemThumbnail } from '../ui/ItemThumbnail';
import { UserAvatar } from '../ui/UserAvatar';
import { BookingActions } from './BookingActions';
import { BookingReview } from './BookingReview';
import { BookingStatusBadge } from './BookingStatusBadge';

interface BookingCardProps {
  booking: Booking;
  userId: number;
  /** The booking was opened by a link: scroll to it and mark it. */
  isHighlighted?: boolean;
  isReviewFormOpenInitially?: boolean;
}

export const BookingCard = ({
  booking,
  userId,
  isHighlighted = false,
  isReviewFormOpenInitially = false,
}: BookingCardProps) => {
  const ref = useRef<HTMLElement>(null);
  const { item_details: item } = booking;
  const isOwner = booking.owner_id === userId;
  const otherSide = isOwner ? booking.requester_details : booking.owner_details;
  const days = getRentalDays(fromApiRange(booking));
  // Hidden listings are available only to their owners.
  const canOpenItem = item.is_published || isOwner;
  const thumbnail = <ItemThumbnail item={item} className="w-28 h-28 rounded-lg" />;

  useEffect(() => {
    if (isHighlighted) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isHighlighted]);

  return (
    <article
      ref={ref}
      className={`border rounded-2xl overflow-hidden ${
        isHighlighted ? 'shadow-lg border-purple-main ring-2 ring-purple-200' : 'border-gray-200'
      }`}
    >
      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between gap-2">
        <div className="space-y-1.5">
          <BookingStatusBadge status={booking.status} isOwner={isOwner} />
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <Calendar size={14} className="text-gray-500" />
            {formatDate(booking.start_date, 'MMM d')} – {formatDate(booking.end_date, 'MMM d, yyyy')}
          </div>
        </div>
        <div className="text-right">
          <div className="font-semibold text-sm">{formatPrice(booking.total_price)}</div>
          {!!booking.deposit && (
            <div className="text-xs text-gray-500">Deposit: {formatPrice(booking.deposit)}</div>
          )}
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex gap-4">
          {canOpenItem ? (
            <Link to={`/product/${item.id}`} className="flex-shrink-0">
              {thumbnail}
            </Link>
          ) : (
            <div className="relative flex-shrink-0">
              {thumbnail}
              <div className="absolute inset-0 flex items-center justify-center bg-gray-200/30">
                <Archive className="w-5 h-5 text-gray-500" />
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h3 className={`font-medium line-clamp-2 ${canOpenItem ? 'text-gray-800' : 'text-gray-500'}`}>
              {canOpenItem ? (
                <Link to={`/product/${item.id}`} className="hover:text-purple-main transition-colors">
                  {item.name}
                </Link>
              ) : (
                item.name
              )}
              {!item.is_published && <span className="text-xs text-gray-500"> (unpublished)</span>}
            </h3>
            <p className="text-xs text-gray-500 mt-1 mb-3">{formatCount(days, 'day')}</p>
            <div className="flex items-center gap-2.5">
              <UserAvatar user={otherSide} size={28} />
              <p className="text-sm font-medium">
                <span className="text-xs font-normal text-gray-500">{isOwner ? 'Renter' : 'Owner'}:</span>{' '}
                {otherSide.is_deleted ? (
                  <span className="text-gray-500 italic">{otherSide.first_name}</span>
                ) : (
                  <Link to={`/public-profiles/${otherSide.id}`} className="hover:text-purple-main">
                    {otherSide.first_name}
                  </Link>
                )}
              </p>
            </div>
          </div>
        </div>

        <BookingActions booking={booking} userId={userId} />
        {booking.status === 'completed' && (
          <BookingReview booking={booking} userId={userId} isFormOpenInitially={isReviewFormOpenInitially} />
        )}
      </div>
    </article>
  );
};
