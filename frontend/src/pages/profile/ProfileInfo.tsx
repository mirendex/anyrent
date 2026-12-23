import { useNavigate } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { formatPhone } from '../../utils/phone';
import { ProfileStats } from '../../components/profile/ProfileStats';
import { ReviewList } from '../../components/reviews/ReviewList';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Spinner } from '../../components/ui/Spinner';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useMyProfile, usePublicProfile } from '../../hooks/useProfile';

const ProfileInfo = () => {
  usePageMeta({
    title: 'My profile | AnyRent',
    description: 'Your details, listings and bookings.',
    noindex: true,
  });

  const navigate = useNavigate();
  const { data: profile, error, refetch } = useMyProfile();
  // Statistics are only in the public version of the profile.
  const { data: publicProfile } = usePublicProfile(profile?.user.id);

  if (!profile) {
    return error ? (
      <ErrorState title="Your profile couldn't be loaded" error={error} onRetry={refetch} />
    ) : (
      <Spinner />
    );
  }

  const contacts = [
    { icon: Mail, value: profile.user.email },
    { icon: Phone, value: formatPhone(profile.user.phone_number) },
    { icon: MapPin, value: profile.city?.name },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-semibold mb-6">Contact details</h2>
        <div className="space-y-4 mb-6">
          {contacts.map(({ icon: Icon, value }, index) => (
            <div key={index} className="flex items-center gap-3">
              <Icon className="w-5 h-5 flex-shrink-0 text-gray-400" />
              <span className="min-w-0 break-words">{value || 'Not set'}</span>
            </div>
          ))}
        </div>
        <Button variant="outline" onClick={() => navigate('/profile/settings')}>
          Edit profile
        </Button>
      </Card>

      {publicProfile && (
        <Card>
          <h2 className="text-xl font-semibold mb-6">Statistics</h2>
          <ProfileStats profile={publicProfile} />
        </Card>
      )}

      <Card>
        <h2 className="text-xl font-semibold mb-4">
          Reviews {publicProfile && `(${publicProfile.reviews_count})`}
        </h2>
        <ReviewList userId={profile.user.id} />
      </Card>
    </div>
  );
};

export default ProfileInfo;
