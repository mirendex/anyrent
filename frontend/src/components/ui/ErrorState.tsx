import { AlertCircle } from 'lucide-react';
import { useGoBack } from '../../hooks/useGoBack';
import { getErrorMessage } from '../../lib/errors';
import { Button } from './Button';

interface ErrorStateProps {
  title: string;
  /** Text, or an error from which the text is taken. */
  message?: string;
  error?: unknown;
  onRetry?: () => void;
}

export const ErrorState = ({ title, message, error, onRetry }: ErrorStateProps) => {
  const goBack = useGoBack('/');
  return (
    <div className="px-4 py-16 text-center">
      <AlertCircle className="mx-auto h-16 w-16 text-red mb-6" />
      <h2 className="text-2xl font-bold mb-4 text-content-main">{title}</h2>
      <p className="mb-8 text-gray-600 max-w-md mx-auto">{message ?? getErrorMessage(error)}</p>
      <Button onClick={onRetry ?? goBack} variant="outline">
        {onRetry ? 'Try again' : 'Back'}
      </Button>
    </div>
  );
};
