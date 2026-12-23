import { Suspense } from 'react';
import { Outlet, useMatch } from 'react-router-dom';
import { ProfileSidebar } from '../../components/profile/ProfileSidebar';
import { Spinner } from '../../components/ui/Spinner';

const ProfileLayout = () => {
  const isMainPage = useMatch('/profile') !== null;
  return (
    <div className="page-container pb-8 md:pt-8 md:grid md:grid-cols-[minmax(230px,1fr),3fr] md:gap-6 lg:gap-8 md:items-start">
      {/* On phones the menu is a part of the main profile page. */}
      <aside className={`mb-6 md:mb-0 md:block ${isMainPage ? '' : 'hidden'}`}>
        <ProfileSidebar />
      </aside>
      <div className="min-w-0">
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
};

export default ProfileLayout;
