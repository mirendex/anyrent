import { AlertCircle, Home } from 'lucide-react';
import { LinkButton } from '../components/ui/LinkButton';
import { usePageMeta } from '../hooks/usePageMeta';

const NotFound = () => {
  usePageMeta({
    title: 'Page not found | AnyRent',
    description: 'The address may be wrong, or the page has been removed.',
    noindex: true,
  });

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 text-center">
      <AlertCircle className="h-24 w-24 text-purple-main mb-6" />
      <h1 className="text-8xl font-bold bg-gradient-to-r from-purple-main to-purple-light bg-clip-text text-transparent mb-4">
        404
      </h1>
      <p className="text-xl text-gray-600 mb-8 max-w-md">
        We can't find that page. The address may be wrong, or the page may have been removed.
      </p>
      <LinkButton to="/" icon={Home}>
        Home page
      </LinkButton>
    </div>
  );
};

export default NotFound;
