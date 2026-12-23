import { Suspense, useEffect } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Footer } from './components/layout/Footer';
import { MobileHeader } from './components/layout/MobileHeader';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { Navbar } from './components/layout/Navbar';
import { Spinner } from './components/ui/Spinner';
import { useInitialCity } from './hooks/useInitialCity';
import { useIsMobile } from './hooks/useMediaQuery';
import { useNotificationSocket } from './hooks/useNotifications';
import { restoreSession } from './lib/session';
import { useAuthStore, useCurrentUser } from './stores/authStore';
import { isChatPath } from './utils/paths';

/** Layout shared by all pages. */
export const App = () => {
  const isReady = useAuthStore(state => state.isReady);
  const userId = useCurrentUser()?.id;
  const isMobile = useIsMobile();
  const { pathname } = useLocation();

  useEffect(() => {
    restoreSession();
  }, []);
  useInitialCity();
  useNotificationSocket();

  if (!isReady) return <Spinner className="min-h-screen" />;

  // On phones an open chat takes the whole screen, with the message field at the bottom.
  const isFullscreenChat = isMobile && isChatPath(pathname);
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {isMobile ? <MobileHeader /> : <Navbar />}
      {/* The cache is cleared when the user changes, and the key makes the opened page load its data again. */}
      <main key={userId} className="flex-grow">
        <Suspense fallback={<Spinner className="min-h-[60vh]" />}>
          <Outlet />
        </Suspense>
      </main>
      {!isFullscreenChat && <Footer />}
      {isMobile && !isFullscreenChat && <MobileTabBar />}
      <ScrollRestoration />
    </div>
  );
};
