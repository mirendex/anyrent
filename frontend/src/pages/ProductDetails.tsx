import { useParams } from 'react-router-dom';
import { Archive, ArrowLeft, MapPin } from 'lucide-react';
import { CheckNotice } from '../components/listings/CheckNotice';
import { BookingPanel } from '../components/product/BookingPanel';
import { MobileBookingBar } from '../components/product/MobileBookingBar';
import { OwnerInfo } from '../components/product/OwnerInfo';
import { ProductActions } from '../components/product/ProductActions';
import { ProductGallery } from '../components/product/ProductGallery';
import { RentalTerms } from '../components/product/RentalTerms';
import { SimilarProducts } from '../components/product/SimilarProducts';
import { ProductDetailsSkeleton } from '../components/skeletons/ProductDetailsSkeleton';
import { Card } from '../components/ui/Card';
import { ErrorState } from '../components/ui/ErrorState';
import { useBookings } from '../hooks/useBookings';
import { useGoBack } from '../hooks/useGoBack';
import { useCountView, useItem } from '../hooks/useItems';
import { useIsMobile } from '../hooks/useMediaQuery';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCurrentUser } from '../stores/authStore';
import type { Item } from '../types';
import { formatPrice } from '../utils/rentalPrice';

/** The texts are the same as in backend/seo/pages.py. */
const getPageMeta = (item: Item) => ({
  title: `${item.name} for rent in ${item.city.name}, ${formatPrice(item.price_per_day)} per day | AnyRent`,
  description:
    `Rent this item in ${item.city.name} for ${formatPrice(item.price_per_day)} per day. ` +
    `${item.deposit ? `Deposit: ${formatPrice(item.deposit)}.` : 'No deposit.'} ` +
    'See the photos, reviews and available dates.',
});

const Product = ({ item }: { item: Item }) => {
  const user = useCurrentUser();
  const goBack = useGoBack('/catalog');
  const isMobile = useIsMobile();
  const { data: bookings } = useBookings();
  const activeBooking = bookings?.find(
    booking =>
      booking.item === item.id &&
      booking.requester === user?.id &&
      (booking.status === 'pending' || booking.status === 'approved'),
  );
  useCountView(item);

  return (
    <div className="page-container pb-8 md:pt-8">
      <div className="md:hidden sticky top-0 z-40 -mx-4 flex items-center justify-between rounded-b-[30px] bg-white px-4 pt-4 pb-2">
        <button type="button" onClick={goBack} className="p-2" aria-label="Back">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <ProductActions item={item} />
      </div>

      {/* On phones the columns disappear (`contents`) and `order` puts their blocks into one list. */}
      <div className="grid gap-4 md:grid-cols-[1.5fr,1fr] md:gap-8">
        <div className="contents md:block md:min-w-0 md:space-y-6">
          <Card className="min-w-0 md:p-6">
            <ProductGallery images={item.images} title={item.name} />
          </Card>
          <Card className="order-3 p-4 md:p-6">
            <OwnerInfo item={item} />
          </Card>
          <Card className="order-4 p-4 md:p-6">
            <h2 className="text-lg font-semibold mb-2">Description</h2>
            <p className="text-gray-600 whitespace-pre-line break-words">{item.description}</p>
          </Card>
        </div>

        <div className="contents md:block md:min-w-0 md:space-y-6">
          <Card className="order-1 -mt-4 rounded-t-none p-4 md:mt-0 md:rounded-t-[30px] md:p-6">
            <CheckNotice item={item} className="mb-4" />
            {!item.is_published && !item.check && (
              <p className="mb-4 flex items-center gap-2 rounded-2xl bg-gray-100 px-4 py-3 text-sm text-gray-600">
                <Archive className="h-5 w-5 flex-shrink-0" />
                This listing is unpublished. Only you can see it.
              </p>
            )}
            <div className="flex items-start justify-between gap-4 mb-2 md:mb-4">
              <h1 className="min-w-0 break-words text-2xl font-bold">{item.name}</h1>
              <div className="hidden md:block">
                <ProductActions item={item} />
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-gray-500 text-sm">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              {item.city.name}
              {item.district && `, ${item.district.name}`}
            </p>
            {!isMobile && (
              <div className="mt-5">
                <BookingPanel item={item} activeBooking={activeBooking} />
              </div>
            )}
          </Card>
          <Card className="order-2 p-4 md:p-6">
            <RentalTerms item={item} />
          </Card>
        </div>
      </div>

      <SimilarProducts item={item} />
      {isMobile && <MobileBookingBar item={item} activeBooking={activeBooking} />}
    </div>
  );
};

const ProductDetails = () => {
  const id = Number(useParams().id);
  const { data: item, error } = useItem(id);

  usePageMeta({
    ...(item
      ? getPageMeta(item)
      : { title: 'Listing | AnyRent', description: 'An item for rent on AnyRent.' }),
    noindex: !!error || item?.is_published === false,
  });

  if (item) {
    // The key resets the photo and the chosen dates when a similar listing is opened.
    return <Product key={item.id} item={item} />;
  }
  if (error || !Number.isInteger(id)) {
    return <ErrorState title="The listing couldn't be opened" message="The owner may have unpublished it." />;
  }
  return <ProductDetailsSkeleton />;
};

export default ProductDetails;
