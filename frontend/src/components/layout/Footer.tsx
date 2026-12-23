import { Link, useLocation } from 'react-router-dom';
import { SUPPORT_EMAIL } from '../../config';
import { AboutPage, FaqPage, RentOutPage } from '../../pages';
import { isProductPath } from '../../utils/paths';

const PATHS_WITHOUT_FOOTER = ['/auth', '/reset-password'];
const LINK = 'text-gray-600 hover:text-purple-main transition-colors';

const SECTIONS = [
  { title: 'Company', links: [{ to: '/about', label: 'About', preload: AboutPage.preload }] },
  {
    title: 'For owners',
    links: [{ to: '/rent-out', label: 'Rent out your things', preload: RentOutPage.preload }],
  },
  {
    title: 'Help',
    links: [
      { to: '/faq', label: 'Questions and answers', preload: FaqPage.preload },
      { to: '/support', label: 'Support' },
    ],
  },
];

export const Footer = () => {
  const { pathname } = useLocation();
  if (PATHS_WITHOUT_FOOTER.includes(pathname)) return null;

  // On phones there is the navigation under the footer, and on a listing page also the booking button.
  const mobilePadding = isProductPath(pathname)
    ? 'pb-[calc(8rem+env(safe-area-inset-bottom))]'
    : 'pb-[calc(4rem+env(safe-area-inset-bottom))]';

  return (
    <footer className={`page-container ${mobilePadding} md:pb-0`}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-8">
        <div className="space-y-4 col-span-2 md:col-span-1">
          <Link to="/" className="text-2xl font-bold text-purple-main">
            AnyRent
          </Link>
          <p className="text-gray-600 text-sm">Rent things from people nearby</p>
          <a href={`mailto:${SUPPORT_EMAIL}`} className={`block text-sm ${LINK}`}>
            {SUPPORT_EMAIL}
          </a>
        </div>
        {SECTIONS.map(({ title, links }) => (
          <div key={title}>
            <h3 className="font-semibold mb-3">{title}</h3>
            <ul className="space-y-1.5">
              {links.map(({ to, label, preload }) => (
                <li key={to}>
                  <Link to={to} className={`text-sm ${LINK}`} onMouseEnter={preload}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="border-t py-6 text-xs md:text-sm text-gray-600">© {new Date().getFullYear()} AnyRent</p>
    </footer>
  );
};
