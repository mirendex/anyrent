import { useFormState } from 'react-hook-form';
import { Card } from '../ui/Card';
import type { ListingFormValues } from './listingFormValues';

/** All errors of the listing form in one place: the form is long and some fields may be out of sight. */
export const FormErrors = () => {
  const { errors } = useFormState<ListingFormValues>();
  const messages = Object.entries(errors).map(([field, error]) => [field, error.message] as const);
  if (messages.length === 0) return null;

  return (
    <Card>
      <h2 className="text-xl font-semibold mb-4">Please check the form</h2>
      <div className="text-red text-sm">
        <p className="mb-2">These fields need your attention:</p>
        <ul className="space-y-1">
          {messages.map(([field, message]) => (
            <li key={field}>• {message}</li>
          ))}
        </ul>
      </div>
    </Card>
  );
};
