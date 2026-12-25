import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckNotice } from '../components/listings/CheckNotice';
import { ListingForm } from '../components/listings/ListingForm';
import {
  getItemFormValues,
  toListingFormData,
  type ListingFormValues,
  type Photo,
} from '../components/listings/listingFormValues';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/ui/ErrorState';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import { useItem, useUpdateItem, type ItemPhotoChanges } from '../hooks/useItems';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCurrentUser } from '../stores/authStore';
import type { Item, ItemImage } from '../types';
import { compressImage } from '../utils/images';

const MY_LISTINGS_PATH = '/profile/listings';

/**
 * Compares the photos of the form with the ones on the server. If the previous attempt to save failed
 * halfway, the photos it has uploaded are among `savedPhotos`, so they are replaced and not duplicated.
 */
async function getPhotoChanges(savedPhotos: ItemImage[], photos: Photo[]): Promise<ItemPhotoChanges> {
  const order = await Promise.all(
    photos.map(photo => ('file' in photo ? compressImage(photo.file) : photo.id)),
  );
  return {
    order,
    added: order.filter(photo => typeof photo !== 'number'),
    removedIds: savedPhotos.map(({ id }) => id).filter(id => !order.includes(id)),
  };
}

const EditListingForm = ({ item }: { item: Item }) => {
  const navigate = useNavigate();
  const { mutate: updateItem, isPending, error } = useUpdateItem();
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  // Remembered from the beginning: if saving fails halfway, the listing is already hidden at the next attempt.
  const [publish] = useState(item.is_published || !!item.check);

  const handleSubmit = async (values: ListingFormValues) => {
    const photos = await getPhotoChanges(item.images, values.images);
    updateItem(
      // A listing that the owner has hidden stays hidden.
      { id: item.id, data: toListingFormData(values), photos, publish },
      { onSuccess: () => navigate(MY_LISTINGS_PATH) },
    );
  };

  return (
    <div className="page-container max-w-5xl pt-2 md:pt-8 pb-24 md:pb-8">
      <div className="flex items-center gap-4 mb-4 md:mb-8">
        <Link
          to={MY_LISTINGS_PATH}
          className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Back to my listings"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-xl font-bold truncate">Edit: {item.name}</h1>
      </div>
      <CheckNotice item={item} className="mb-6" />
      <ListingForm
        defaultValues={getItemFormValues(item)}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => setIsCancelModalOpen(true)}
        isSaving={isPending}
        error={error}
      />
      <Modal isOpen={isCancelModalOpen} onClose={() => setIsCancelModalOpen(false)} title="Discard changes?">
        <p className="text-gray-600 mb-4">Your changes haven't been saved.</p>
        <div className="flex gap-3">
          <Button variant="outline" fullWidth onClick={() => setIsCancelModalOpen(false)}>
            Keep editing
          </Button>
          <Button fullWidth onClick={() => navigate(MY_LISTINGS_PATH)}>
            Discard
          </Button>
        </div>
      </Modal>
    </div>
  );
};

const EditListing = () => {
  const { id } = useParams();
  const user = useCurrentUser();
  const { data: item, isLoading, error, refetch } = useItem(Number(id));

  usePageMeta({
    title: item ? `Edit: ${item.name}` : 'Edit listing',
    description: 'Change your listing on AnyRent.',
    noindex: true,
  });

  if (isLoading) return <Spinner className="min-h-[60vh]" />;
  if (!item) return <ErrorState title="The listing couldn't be opened" error={error} onRetry={refetch} />;
  if (item.owner !== user?.id) {
    return <ErrorState title="This isn't your listing" message="Only the owner can edit it." />;
  }
  // The key gives every listing a form of its own.
  return <EditListingForm key={item.id} item={item} />;
};

export default EditListing;
