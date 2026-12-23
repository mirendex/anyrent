import { MobileProfileHeader } from '../../components/profile/MobileProfileHeader';
import { DeleteAccount } from '../../components/profile/settings/DeleteAccount';
import { EmailForm } from '../../components/profile/settings/EmailForm';
import { PasswordSettings } from '../../components/profile/settings/PasswordSettings';
import { ProfileForm } from '../../components/profile/settings/ProfileForm';
import { ErrorState } from '../../components/ui/ErrorState';
import { Spinner } from '../../components/ui/Spinner';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useMyProfile } from '../../hooks/useProfile';

const Settings = () => {
  const { data: profile, error, refetch } = useMyProfile();
  if (!profile) {
    return error ? (
      <ErrorState title="Your settings couldn't be loaded" error={error} onRetry={refetch} />
    ) : (
      <Spinner />
    );
  }
  return (
    <div className="space-y-6">
      <ProfileForm profile={profile} />
      <EmailForm email={profile.user.email} />
      <PasswordSettings phoneNumber={profile.user.phone_number} />
      <DeleteAccount />
    </div>
  );
};

const ProfileSettings = () => {
  usePageMeta({
    title: 'Settings | AnyRent',
    description: 'Your personal details, email and password.',
    noindex: true,
  });

  return (
    <>
      <MobileProfileHeader title="Settings" />
      <Settings />
    </>
  );
};

export default ProfileSettings;
