import { AlertCircle } from 'lucide-react';
import { getErrorMessage } from '../../lib/errors';

/** Error of a form or an action. Shows nothing when there is no error. */
export const ErrorMessage = ({ error, className = '' }: { error: unknown; className?: string }) =>
  error ? (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red ${className}`}
    >
      <AlertCircle className="h-5 w-5 flex-shrink-0" />
      <span>{getErrorMessage(error)}</span>
    </div>
  ) : null;
