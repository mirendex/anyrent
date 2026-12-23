import { Heart } from 'lucide-react';
import { LinkButton } from '../components/ui/LinkButton';
import { ProductGrid } from '../components/ProductGrid';
import { ProfileSidebar } from '../components/profile/ProfileSidebar';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { usePageMeta } from '../hooks/usePageMeta';
import { useWishlistItems } from '../hooks/useWishlist';
import { useCurrentUser } from '../stores/authStore';

const Favorites = () => {
  usePageMeta({
    title: 'Favorites | AnyRent',
    description: "The listings you've saved on AnyRent.",
    noindex: true,
  });
  const user = useCurrentUser();
  const { items, isLoading, error, refetch } = useWishlistItems();

  const renderItems = () => {
    if (error)
      return <ErrorState title="Your favorites couldn't be loaded" error={error} onRetry={refetch} />;
    if (isLoading) return <ProductGrid items={undefined} skeletonCount={8} />;
    if (items.length > 0) return <ProductGrid items={items} />;
    return (
      <EmptyState
        icon={Heart}
        title="No favorites yet"
        message={
          <>
            Tap the heart <Heart className="w-4 h-4 inline text-red fill-current" /> on a listing to save it
            here.
          </>
        }
      >
        <LinkButton to="/" variant="outline">
          See all listings
        </LinkButton>
      </EmptyState>
    );
  };

  return (
    <div
      className={`page-container pt-4 pb-16 md:py-8 ${user ? 'md:grid md:grid-cols-[minmax(230px,1fr),3fr] md:gap-6 lg:gap-8' : ''}`}
    >
      {user && (
        <div className="hidden md:block">
          <ProfileSidebar />
        </div>
      )}
      <Card className="min-w-0 p-4 md:p-6 min-h-[400px]">
        <h1 className="text-xl md:text-2xl font-bold mb-4 md:mb-6">Favorites</h1>
        {renderItems()}
      </Card>
    </div>
  );
};

export default Favorites;
