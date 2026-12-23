import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useUpdateEmail } from '../../../hooks/useProfile';
import { Button } from '../../ui/Button';
import { ErrorMessage } from '../../ui/ErrorMessage';
import { Input } from '../../ui/Input';
import { SettingsCard } from './SettingsCard';
import { SuccessMessage } from './SuccessMessage';

/** An empty field removes the address. */
const schema = z.object({ email: z.string().trim().email('Enter a valid email').or(z.literal('')) });

export const EmailForm = ({ email }: { email: string | null }) => {
  const update = useUpdateEmail();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: email ?? '' } });

  return (
    <SettingsCard title="Email">
      {/* The browser has its own messages about a wrong address, ours are in the style of the site. */}
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(values =>
          update.mutate(values.email || null, { onSuccess: () => reset(values) }),
        )}
      >
        <Input
          {...register('email')}
          label="Email address"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
        />
        <ErrorMessage error={update.error} />
        {update.isSuccess && !isDirty && <SuccessMessage>Saved</SuccessMessage>}
        <Button type="submit" loading={update.isPending} className="w-full md:w-auto">
          Save email
        </Button>
      </form>
    </SettingsCard>
  );
};
