import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useConfirmRegistration, useLogin, useRegister, type CodeChannel } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Input } from '../ui/Input';
import { AuthCard } from './AuthCard';
import { AuthModeLink } from './AuthModeLink';
import { CodeForm } from './CodeForm';
import { PasswordInput } from './PasswordInput';
import { PhoneInput } from './PhoneInput';
import { formatPhone } from '../../utils/phone';
import { newPasswordSchema, phoneNumberSchema } from './schemas';

const schema = z.object({
  first_name: z.string().trim().min(2, 'At least 2 characters'),
  phone_number: phoneNumberSchema,
  password: newPasswordSchema,
});

type RegistrationData = z.infer<typeof schema>;

const getSentText = (channel: CodeChannel, phoneNumber: string) =>
  ({
    telegram: 'We sent the code to your Telegram.',
    sms: `We texted the code to ${formatPhone(phoneNumber)}`,
    console: 'The code is in the server log.',
  })[channel];

/** Registration form, then the confirmation of the phone number. */
export const Registration = () => {
  const [sentCode, setSentCode] = useState<{ data: RegistrationData; channel: CodeChannel } | null>(null);
  const requestCode = useRegister();
  const confirm = useConfirmRegistration();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { first_name: '', phone_number: '', password: '' },
  });

  if (sentCode) {
    const { data, channel } = sentCode;

    // The code cannot be used twice, so if signing in fails, only this step is repeated.
    if (confirm.isSuccess) {
      return (
        <AuthCard title="Your account is ready" subtitle="Sign in to start using it.">
          <ErrorMessage error={login.error} className="mb-6" />
          <Button fullWidth loading={login.isPending} onClick={() => login.mutate(data)}>
            Sign in
          </Button>
        </AuthCard>
      );
    }

    return (
      <AuthCard title="Confirm your number" subtitle={getSentText(channel, data.phone_number)}>
        <CodeForm
          submitLabel="Confirm"
          onSubmit={async code => {
            await confirm.mutateAsync(code);
            login.mutate(data);
          }}
          onResend={async () => {
            const { sent_via } = await requestCode.mutateAsync(data);
            setSentCode({ data, channel: sent_via });
          }}
        />
        <button
          type="button"
          onClick={() => setSentCode(null)}
          className="block mx-auto mt-6 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          Change phone number
        </button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create an account" subtitle="We'll send a code to confirm your phone number.">
      <form
        className="space-y-5"
        onSubmit={handleSubmit(data => {
          requestCode.mutate(data, { onSuccess: ({ sent_via }) => setSentCode({ data, channel: sent_via }) });
        })}
      >
        <ErrorMessage error={requestCode.error} />
        <Input
          {...register('first_name')}
          label="First name"
          placeholder="Enter your first name"
          error={errors.first_name?.message}
          autoComplete="given-name"
        />
        <PhoneInput {...register('phone_number')} error={errors.phone_number?.message} />
        <PasswordInput
          {...register('password')}
          label="Password"
          placeholder="Choose a password"
          error={errors.password?.message}
          autoComplete="new-password"
        />
        <Button type="submit" fullWidth loading={requestCode.isPending}>
          Create account
        </Button>
      </form>
      <AuthModeLink to="/auth">Already have an account? Sign in</AuthModeLink>
    </AuthCard>
  );
};
