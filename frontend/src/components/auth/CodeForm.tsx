import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Input } from '../ui/Input';

const RESEND_DELAY_SECONDS = 60;

const schema = z.object({ code: z.string().regex(/^\d{6}$/, 'The code has 6 digits') });

interface CodeFormProps {
  submitLabel: string;
  onSubmit: (code: string) => Promise<unknown>;
  onResend: () => Promise<unknown>;
}

/** Field for a confirmation code that has just been sent to the user. */
export const CodeForm = ({ submitLabel, onSubmit, onResend }: CodeFormProps) => {
  const [secondsLeft, setSecondsLeft] = useState(RESEND_DELAY_SECONDS);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { code: '' } });

  const submit = useMutation({ mutationFn: onSubmit });
  const resend = useMutation({
    mutationFn: onResend,
    onSuccess: () => {
      setSecondsLeft(RESEND_DELAY_SECONDS);
      submit.reset();
      reset();
    },
  });

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = window.setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  return (
    <form className="space-y-6" onSubmit={handleSubmit(({ code }) => submit.mutate(code))}>
      <ErrorMessage error={submit.error ?? resend.error} />
      <div className="max-w-[220px] mx-auto">
        <Input
          {...register('code')}
          label="Confirmation code"
          placeholder="000000"
          error={errors.code?.message}
          inputMode="numeric"
          maxLength={6}
          autoComplete="one-time-code"
          className="text-center text-xl tracking-[0.3em]"
        />
      </div>
      <Button type="submit" fullWidth loading={submit.isPending} disabled={resend.isPending}>
        {submitLabel}
      </Button>
      <button
        type="button"
        onClick={() => resend.mutate()}
        disabled={secondsLeft > 0 || resend.isPending}
        className="block mx-auto text-sm font-medium text-purple-main hover:text-purple-dark transition-colors disabled:text-gray-400 disabled:cursor-not-allowed"
      >
        {secondsLeft > 0 ? `Resend the code in ${secondsLeft} s` : 'Resend the code'}
      </button>
    </form>
  );
};
