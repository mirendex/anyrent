import { AlertCircle } from 'lucide-react';
import { SUPPORT_EMAIL } from '../../config';
import { Button } from '../ui/Button';

/**
 * Replaces the whole site after an unexpected error. It also comes here when a page cannot be loaded
 * because its file has disappeared from the server with a new version, then reloading helps.
 */
export const AppError = () => (
  <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-background">
    <AlertCircle className="h-16 w-16 text-red mb-6" />
    <h1 className="text-2xl font-bold mb-4 text-content-main">Something went wrong</h1>
    <p className="mb-8 text-gray-600 max-w-md">
      Reload the page. If it happens again, write to us:{' '}
      <a href={`mailto:${SUPPORT_EMAIL}`} className="text-purple-main hover:underline">
        {SUPPORT_EMAIL}
      </a>
    </p>
    <Button onClick={() => window.location.reload()}>Reload the page</Button>
  </div>
);
