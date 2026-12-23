import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { getFieldErrors } from '../../lib/errors';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { FormErrors } from './FormErrors';
import { EMPTY_LISTING, listingSchema, type ListingFormValues } from './listingFormValues';
import { ListingTips } from './ListingTips';
import { MainInfoSection } from './MainInfoSection';
import { RentalTermsSection } from './RentalTermsSection';

interface ListingFormProps {
  defaultValues: ListingFormValues;
  submitLabel: string;
  onSubmit: (values: ListingFormValues) => void | Promise<void>;
  onCancel: () => void;
  /** Called on every change, e.g. to save a draft. */
  onValuesChange?: (values: ListingFormValues) => void;
  isSaving: boolean;
  /** Answer of the server to the last attempt to save the listing. */
  error: unknown;
}

/** The form of a new or an existing listing. */
export const ListingForm = ({
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
  onValuesChange,
  isSaving,
  error,
}: ListingFormProps) => {
  const form = useForm<ListingFormValues>({ resolver: zodResolver(listingSchema), defaultValues });
  const { handleSubmit, setError, subscribe } = form;

  useEffect(() => {
    if (!onValuesChange) return;
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => onValuesChange(values),
    });
  }, [subscribe, onValuesChange]);

  useEffect(() => {
    Object.entries(getFieldErrors(error)).forEach(([field, message]) => {
      if (field in EMPTY_LISTING) setError(field as keyof ListingFormValues, { message });
    });
  }, [error, setError]);

  return (
    <FormProvider {...form}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="lg:col-span-2 space-y-6">
          <MainInfoSection />
          <RentalTermsSection />
          <div className="md:hidden empty:hidden">
            <FormErrors />
          </div>
          <ErrorMessage error={error} />
          <div className="flex flex-col md:flex-row gap-4">
            <Button variant="outline" fullWidth onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" fullWidth loading={form.formState.isSubmitting || isSaving}>
              {submitLabel}
            </Button>
          </div>
        </form>
        <aside className="hidden md:block space-y-6">
          <ListingTips />
          <FormErrors />
        </aside>
      </div>
    </FormProvider>
  );
};
