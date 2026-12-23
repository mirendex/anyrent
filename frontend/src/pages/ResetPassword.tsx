import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthCard } from '../components/auth/AuthCard';
import { PasswordResetForm } from '../components/auth/PasswordResetForm';
import { PhoneInput } from '../components/auth/PhoneInput';
import { phoneNumberSchema } from '../components/auth/schemas';
import { Button } from '../components/ui/Button';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { useRequestPasswordReset } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { useCurrentUser } from '../stores/authStore';

const schema = z.object({ phone_number: phoneNumberSchema });

const ResetPassword = () => {
  usePageMeta({
    title: 'Reset your password | AnyRent',
    description: 'Get back into your AnyRent account.',
    noindex: true,
  });

  const user = useCurrentUser();
  const navigate = useNavigate();
  const requestCode = useRequestPasswordReset();
  /** The number to which the code was sent. */
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  const [isChanged, setIsChanged] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { phone_number: '' } });

  if (user) return <Navigate to="/profile" replace />;

  if (isChanged) {
    return (
      <AuthCard title="Password changed" subtitle="You can sign in with the new password now.">
        <Button fullWidth onClick={() => navigate('/auth')}>
          Sign in
        </Button>
      </AuthCard>
    );
  }

  if (phoneNumber) {
    return (
      <AuthCard title="Reset your password" onBack={() => setPhoneNumber(null)}>
        <PasswordResetForm phoneNumber={phoneNumber} onSuccess={() => setIsChanged(true)} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your phone number to get a code"
      onBack={() => navigate('/auth')}
    >
      <form
        className="space-y-6"
        onSubmit={handleSubmit(data =>
          requestCode.mutate(data, { onSuccess: () => setPhoneNumber(data.phone_number) }),
        )}
      >
        <ErrorMessage error={requestCode.error} />
        <div>
          <PhoneInput {...register('phone_number')} error={errors.phone_number?.message} />
          <p className="text-xs text-gray-500 mt-1">We'll send the code by Telegram or SMS.</p>
        </div>
        <Button type="submit" fullWidth loading={requestCode.isPending}>
          Send code
        </Button>
      </form>
    </AuthCard>
  );
};

export default ResetPassword;
