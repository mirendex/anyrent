import { createBrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AppError } from './components/layout/AppError';
import { PrivateRoute } from './components/layout/PrivateRoute';
import * as pages from './pages';

/**
 * Every path must also be in backend/seo/urls.py, otherwise the server answers with 404,
 * and its first segment in utils/paths.ts.
 */
export const router = createBrowserRouter([
  {
    element: <App />,
    errorElement: <AppError />,
    children: [
      { path: '/', element: <pages.HomePage /> },
      { path: '/catalog', element: <pages.CatalogPage /> },
      { path: '/search', element: <pages.SearchPage /> },
      { path: '/categories', element: <pages.CategoriesPage /> },
      { path: '/product/:id', element: <pages.ProductDetailsPage /> },
      { path: '/public-profiles/:userId', element: <pages.PublicProfilePage /> },
      { path: '/auth', element: <pages.AuthPage /> },
      { path: '/reset-password', element: <pages.ResetPasswordPage /> },
      // Visitors can fill in the form and keep favorites before signing in.
      { path: '/create', element: <pages.CreateListingPage /> },
      { path: '/profile/favorites', element: <pages.FavoritesPage /> },
      { path: '/rent-out', element: <pages.RentOutPage /> },
      { path: '/about', element: <pages.AboutPage /> },
      { path: '/faq', element: <pages.FaqPage /> },
      {
        element: <PrivateRoute />,
        children: [
          { path: '/messages/:chatId?', element: <pages.MessagesPage /> },
          { path: '/support', element: <pages.SupportPage /> },
          { path: '/edit/:id', element: <pages.EditListingPage /> },
          {
            path: '/profile',
            element: <pages.ProfilePage />,
            children: [
              { index: true, element: <pages.ProfileInfoPage /> },
              { path: 'settings', element: <pages.ProfileSettingsPage /> },
              { path: 'listings', element: <pages.MyListingsPage /> },
              { path: 'notifications', element: <pages.NotificationsPage /> },
              { path: 'history', element: <pages.HistoryPage /> },
              { path: 'support', element: <pages.SupportPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <pages.NotFoundPage /> },
    ],
  },
]);
