import { lazy, type ComponentType } from 'react';

type PageModule = { default: ComponentType };

/** A page that is loaded on demand. `preload` starts loading before the click, e.g. on hover. */
function lazyPage(load: () => Promise<PageModule>) {
  return Object.assign(lazy(load), { preload: () => void load().catch(() => undefined) });
}

export const HomePage = lazyPage(() => import('./Home'));
export const CatalogPage = lazyPage(() => import('./Catalog'));
export const SearchPage = lazyPage(() => import('./Search'));
export const CategoriesPage = lazyPage(() => import('./Categories'));
export const ProductDetailsPage = lazyPage(() => import('./ProductDetails'));
export const PublicProfilePage = lazyPage(() => import('./PublicProfile'));
export const AuthPage = lazyPage(() => import('./Auth'));
export const ResetPasswordPage = lazyPage(() => import('./ResetPassword'));
export const CreateListingPage = lazyPage(() => import('./CreateListing'));
export const EditListingPage = lazyPage(() => import('./EditListing'));
export const MessagesPage = lazyPage(() => import('./Messages'));
export const SupportPage = lazyPage(() => import('./Support'));
export const FavoritesPage = lazyPage(() => import('./Favorites'));
export const ProfilePage = lazyPage(() => import('./profile/ProfileLayout'));
export const ProfileInfoPage = lazyPage(() => import('./profile/ProfileInfo'));
export const ProfileSettingsPage = lazyPage(() => import('./profile/ProfileSettings'));
export const MyListingsPage = lazyPage(() => import('./profile/ListingsManagement'));
export const NotificationsPage = lazyPage(() => import('./profile/ProfileNotifications'));
export const HistoryPage = lazyPage(() => import('./profile/TransactionHistory'));
export const RentOutPage = lazyPage(() => import('./RentOut'));
export const AboutPage = lazyPage(() => import('./About'));
export const FaqPage = lazyPage(() => import('./FAQ'));
export const NotFoundPage = lazyPage(() => import('./NotFound'));
