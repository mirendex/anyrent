import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ListingForm } from '../components/listings/ListingForm';
import {
  EMPTY_LISTING,
  toListingFormData,
  type ListingFormValues,
} from '../components/listings/listingFormValues';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import { useCreateItem } from '../hooks/useItems';
import { usePageMeta } from '../hooks/usePageMeta';
import { useMyProfile } from '../hooks/useProfile';
import { useCurrentUser } from '../stores/authStore';
import { useCityStore } from '../stores/cityStore';
import { useDraftListingStore } from '../stores/draftListingStore';
import { compressImage } from '../utils/images';

/** The draft with the user's own city as the default one. */
function getInitialValues(defaultCityId: number | undefined): ListingFormValues {
  const { draft } = useDraftListingStore.getState();
  return { ...EMPTY_LISTING, ...draft, city_id: draft.city_id || String(defaultCityId ?? '') };
}

const CreateListing = () => {
  usePageMeta({
    title: 'New listing | AnyRent',
    description: 'Rent out your item on AnyRent.',
    noindex: true,
  });
  const navigate = useNavigate();
  const user = useCurrentUser();
  const { data: profile, isLoading: isProfileLoading } = useMyProfile();
  const selectedCity = useCityStore(state => state.selectedCity);
  const { saveDraft, clearDraft } = useDraftListingStore.getState();
  const { mutate: createItem, isPending, error } = useCreateItem();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleSubmit = async (values: ListingFormValues) => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    const files = values.images.flatMap(photo => ('file' in photo ? [photo.file] : []));
    const form = toListingFormData(values);
    (await Promise.all(files.map(compressImage))).forEach(file => form.append('images', file));
    createItem(form, {
      onSuccess: () => {
        clearDraft();
        navigate('/profile/listings');
      },
    });
  };

  const goToAuth = (path: string) => navigate(path, { state: { from: '/create' } });

  if (isProfileLoading) return <Spinner className="min-h-[60vh]" />;

  return (
    <div className="page-container max-w-5xl pt-6 md:pt-8 pb-24 md:pb-8">
      <h1 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">New listing</h1>
      <ListingForm
        defaultValues={getInitialValues((profile?.city ?? selectedCity)?.id)}
        submitLabel="Publish listing"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/')}
        onValuesChange={saveDraft}
        isSaving={isPending}
        error={error}
      />
      <Modal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} title="Sign in to publish">
        <div className="space-y-4 p-2 text-center">
          <LogIn className="mx-auto h-12 w-12 text-purple-main" />
          <p className="text-gray-600">You need an account to publish a listing.</p>
          <p className="text-sm text-gray-500">
            Everything you have entered is saved, and you'll come back to this page.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button variant="outline" fullWidth onClick={() => goToAuth('/auth?mode=register')}>
              Create account
            </Button>
            <Button fullWidth onClick={() => goToAuth('/auth')}>
              Sign in
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CreateListing;
