import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useLogin } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { PasswordInput } from './PasswordInput';
import { PhoneInput } from './PhoneInput';
import { phoneNumberSchema } from './schemas';

const schema = z.object({
  phone_number: phoneNumberSchema,
  password: z.string().min(1, 'Enter your password'),
});

export const LoginForm = () => {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { phone_number: '', password: '' } });

  return (
    <form className="space-y-5" onSubmit={handleSubmit(data => login.mutate(data))}>
      <ErrorMessage error={login.error} />
      <PhoneInput {...register('phone_number')} error={errors.phone_number?.message} />
      <PasswordInput
        {...register('password')}
        label="Password"
        placeholder="Enter your password"
        error={errors.password?.message}
        autoComplete="current-password"
      />
      <Button type="submit" fullWidth loading={login.isPending}>
        Sign in
      </Button>
      <Link
        to="/reset-password"
        className="block text-center text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        Forgot your password?
      </Link>
    </form>
  );
};
