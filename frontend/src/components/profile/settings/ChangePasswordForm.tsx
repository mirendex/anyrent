import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useChangePassword } from '../../../hooks/useAuth';
import { PasswordInput } from '../../auth/PasswordInput';
import { newPasswordSchema } from '../../auth/schemas';
import { Button } from '../../ui/Button';
import { ErrorMessage } from '../../ui/ErrorMessage';
import { SuccessMessage } from './SuccessMessage';

const schema = z
  .object({
    current_password: z.string().min(1, 'Enter your current password'),
    new_password: newPasswordSchema,
    new_password_confirm: z.string(),
  })
  .refine(data => data.new_password === data.new_password_confirm, {
    message: "The passwords don't match",
    path: ['new_password_confirm'],
  });

export const ChangePasswordForm = ({ onForgotPassword }: { onForgotPassword: () => void }) => {
  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { current_password: '', new_password: '', new_password_confirm: '' },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(data => changePassword.mutate(data, { onSuccess: () => reset() }))}
    >
      <PasswordInput
        {...register('current_password')}
        label="Current password"
        placeholder="Enter your current password"
        error={errors.current_password?.message}
        autoComplete="current-password"
      />
      <PasswordInput
        {...register('new_password')}
        label="New password"
        placeholder="Choose a new password"
        error={errors.new_password?.message}
        autoComplete="new-password"
      />
      <PasswordInput
        {...register('new_password_confirm')}
        label="Repeat the new password"
        placeholder="Enter it again"
        error={errors.new_password_confirm?.message}
        autoComplete="new-password"
      />
      <ErrorMessage error={changePassword.error} />
      {changePassword.isSuccess && !isDirty && (
        <SuccessMessage>
          Your password has been changed. You'll need to sign in again on your other devices.
        </SuccessMessage>
      )}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <Button type="submit" loading={changePassword.isPending} className="w-full md:w-auto">
          Change password
        </Button>
        <button
          type="button"
          onClick={onForgotPassword}
          className="text-sm text-gray-500 hover:text-purple-main transition-colors font-medium"
        >
          Forgot your password?
        </button>
      </div>
    </form>
  );
};
