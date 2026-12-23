import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRequestPasswordReset, useSetNewPassword, useVerifyPasswordResetCode } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { CodeForm } from './CodeForm';
import { PasswordInput } from './PasswordInput';
import { formatPhone } from '../../utils/phone';
import { newPasswordSchema } from './schemas';

const HINT = 'mb-6 text-center text-sm text-gray-500';

const passwordSchema = z
  .object({ new_password1: newPasswordSchema, new_password2: z.string() })
  .refine(data => data.new_password1 === data.new_password2, {
    message: "The passwords don't match",
    path: ['new_password2'],
  });

interface PasswordResetFormProps {
  phoneNumber: string;
  onSuccess: (newPassword: string) => void;
}

/** Asks for the code that has just been sent to the phone number, then for a new password. */
export const PasswordResetForm = ({ phoneNumber, onSuccess }: PasswordResetFormProps) => {
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);
  const requestCode = useRequestPasswordReset();
  const verifyCode = useVerifyPasswordResetCode();
  const setPassword = useSetNewPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { new_password1: '', new_password2: '' },
  });

  if (confirmedCode === null) {
    return (
      <>
        <p className={HINT}>Enter the code we sent to {formatPhone(phoneNumber)}</p>
        <CodeForm
          submitLabel="Confirm code"
          onSubmit={async code => {
            await verifyCode.mutateAsync({ phone_number: phoneNumber, code });
            setConfirmedCode(code);
          }}
          onResend={() => requestCode.mutateAsync({ phone_number: phoneNumber })}
        />
      </>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit(passwords =>
        setPassword.mutate(
          { phone_number: phoneNumber, code: confirmedCode, ...passwords },
          { onSuccess: () => onSuccess(passwords.new_password1) },
        ),
      )}
    >
      <p className={HINT}>Choose a new password</p>
      <ErrorMessage error={setPassword.error} />
      <PasswordInput
        {...register('new_password1')}
        label="New password"
        placeholder="Enter a new password"
        error={errors.new_password1?.message}
        autoComplete="new-password"
      />
      <PasswordInput
        {...register('new_password2')}
        label="Confirm the new password"
        placeholder="Enter it again"
        error={errors.new_password2?.message}
        autoComplete="new-password"
      />
      <Button type="submit" fullWidth loading={setPassword.isPending}>
        Save password
      </Button>
    </form>
  );
};
