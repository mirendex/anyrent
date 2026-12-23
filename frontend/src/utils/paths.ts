/** First segments of the paths in router.tsx. Everything else on the domain belongs to the server. */
const APP_SECTIONS = [
  'about',
  'auth',
  'catalog',
  'categories',
  'create',
  'edit',
  'faq',
  'messages',
  'product',
  'profile',
  'public-profiles',
  'rent-out',
  'reset-password',
  'search',
  'support',
];

/** Matches the pages of the application, with or without a query string. */
export const APP_PATH_PATTERN = new RegExp(`^/(${APP_SECTIONS.join('|')})?([/?]|$)`);

/** A page with an open chat: a dialog with a user or with the support. */
export const isChatPath = (pathname: string) => /^\/messages\/\d|\/support\/?$/.test(pathname);

/** The page of a listing. On phones it has a panel with the booking button above the navigation. */
export const isProductPath = (pathname: string) => pathname.startsWith('/product/');
