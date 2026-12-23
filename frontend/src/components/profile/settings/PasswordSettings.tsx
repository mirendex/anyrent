import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useLogin, useRequestPasswordReset } from '../../../hooks/useAuth';
import { PasswordResetForm } from '../../auth/PasswordResetForm';
import { formatPhone } from '../../../utils/phone';
import { Button } from '../../ui/Button';
import { ErrorMessage } from '../../ui/ErrorMessage';
import { ChangePasswordForm } from './ChangePasswordForm';
import { SettingsCard } from './SettingsCard';
import { SuccessMessage } from './SuccessMessage';

type Step = 'change' | 'requestCode' | 'reset' | 'done';

/** Change of the password, or its reset with a code for those who do not remember the current one. */
export const PasswordSettings = ({ phoneNumber }: { phoneNumber: string }) => {
  const [step, setStep] = useState<Step>('change');
  const requestCode = useRequestPasswordReset();
  const login = useLogin();

  const cancelButton = (
    <Button variant="outline" onClick={() => setStep('change')} className="w-full md:w-auto">
      Cancel
    </Button>
  );

  return (
    <SettingsCard title="Password">
      {step === 'change' && <ChangePasswordForm onForgotPassword={() => setStep('requestCode')} />}

      {step === 'requestCode' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">We'll send a code to {formatPhone(phoneNumber)}.</p>
          <ErrorMessage error={requestCode.error} />
          <div className="flex flex-col md:flex-row gap-3">
            {cancelButton}
            <Button
              icon={KeyRound}
              loading={requestCode.isPending}
              onClick={() =>
                requestCode.mutate({ phone_number: phoneNumber }, { onSuccess: () => setStep('reset') })
              }
              className="w-full md:w-auto"
            >
              Send code
            </Button>
          </div>
        </div>
      )}

      {step === 'reset' && (
        <div className="max-w-md mx-auto space-y-6">
          <PasswordResetForm
            phoneNumber={phoneNumber}
            onSuccess={password => {
              setStep('done');
              // The reset ends all the sessions, including the one in this browser.
              login.mutate({ phone_number: phoneNumber, password });
            }}
          />
          <div className="flex justify-center">{cancelButton}</div>
        </div>
      )}

      {step === 'done' && <SuccessMessage>Your password has been changed.</SuccessMessage>}
    </SettingsCard>
  );
};
