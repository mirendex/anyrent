import { Calendar, MapPin, Star } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { ProductGrid } from '../components/ProductGrid';
import { ReviewList } from '../components/reviews/ReviewList';
import { Card } from '../components/ui/Card';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { ErrorState } from '../components/ui/ErrorState';
import { Spinner } from '../components/ui/Spinner';
import { UserAvatar } from '../components/ui/UserAvatar';
import { usePublicItems } from '../hooks/useItems';
import { usePageMeta } from '../hooks/usePageMeta';
import { usePublicProfile } from '../hooks/useProfile';
import type { PublicUserProfile } from '../types';
import { formatDate } from '../utils/dates';
import { formatCount } from '../utils/pluralize';
import { getUserStatus } from '../utils/userStatus';

/** The most that the API returns at once. */
const MAX_LISTINGS = 100;

const UserCard = ({ profile }: { profile: PublicUserProfile }) => {
  const status = getUserStatus(profile.last_seen);
  return (
    <Card className="p-6 text-center md:sticky md:top-[100px]">
      <UserAvatar user={profile} size={96} showStatus className="mx-auto mb-4" />
      <h1 className="text-xl font-bold mb-1">{profile.first_name}</h1>
      <p className={`text-sm mb-2 ${status.isOnline ? 'text-green-main' : 'text-gray-500'}`}>{status.text}</p>
      <p className="flex items-center justify-center gap-1 mb-4">
        <Star className="w-5 h-5 text-yellow-400 fill-current" />
        <span className="font-semibold">{profile.average_rating}</span>
        <span className="text-gray-500 ml-1">({formatCount(profile.reviews_count, 'review')})</span>
      </p>
      <div className="space-y-1 text-sm text-gray-500">
        {profile.city && (
          <p className="flex items-center justify-center gap-1.5">
            <MapPin size={14} />
            {profile.city.name}
          </p>
        )}
        <p className="flex items-center justify-center gap-1.5">
          <Calendar size={14} />
          On AnyRent since {formatDate(profile.date_joined, 'MMMM yyyy')}
        </p>
      </div>
      {profile.bio && (
        <p className="text-sm text-gray-600 mt-4 pt-4 border-t border-gray-100 text-left whitespace-pre-line break-words">
          {profile.bio}
        </p>
      )}
    </Card>
  );
};

const PublicProfile = () => {
  const userId = Number(useParams().userId);
  const { data: profile, isLoading } = usePublicProfile(userId);
  const listings = usePublicItems({ owner: userId, limit: MAX_LISTINGS }, { enabled: !!profile });

  usePageMeta(
    profile
      ? {
          title: `${profile.first_name}'s listings | AnyRent`,
          description: `${profile.first_name} on AnyRent: ${formatCount(profile.reviews_count, 'review')}, ${formatCount(profile.active_listings_count, 'active listing')}.`,
        }
      : { title: 'User profile | AnyRent', description: 'A user profile on AnyRent.' },
  );

  if (isLoading) return <Spinner className="min-h-[60vh]" />;
  if (!profile) {
    return (
      <ErrorState
        title="The profile couldn't be opened"
        message="The account may have been deleted. Check the link or try again later."
      />
    );
  }

  return (
    <div className="page-container pt-4 md:pt-8 pb-24 md:pb-8 grid md:grid-cols-[minmax(230px,1fr),3fr] gap-4 md:gap-6 lg:gap-8">
      <aside>
        <UserCard profile={profile} />
      </aside>
      <div className="min-w-0 space-y-6">
        <Card className="p-4 md:p-6">
          <h2 className="text-xl font-semibold mb-4 md:mb-6">Listings ({profile.active_listings_count})</h2>
          <ErrorMessage error={listings.error} />
          {listings.data?.count === 0 && (
            <p className="text-center text-gray-500 py-8">No active listings.</p>
          )}
          {!listings.error && <ProductGrid items={listings.data?.results} skeletonCount={4} />}
        </Card>
        <Card className="p-4 md:p-6">
          <h2 className="text-xl font-semibold mb-4">Reviews ({profile.reviews_count})</h2>
          <ReviewList userId={userId} />
        </Card>
      </div>
    </div>
  );
};

export default PublicProfile;
