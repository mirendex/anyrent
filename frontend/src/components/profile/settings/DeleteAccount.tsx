import { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useDeleteAccount } from '../../../hooks/useAuth';
import { PasswordInput } from '../../auth/PasswordInput';
import { Button } from '../../ui/Button';
import { ErrorMessage } from '../../ui/ErrorMessage';
import { Modal } from '../../ui/Modal';
import { SettingsCard } from './SettingsCard';

const DeleteAccountForm = ({ onCancel }: { onCancel: () => void }) => {
  const [password, setPassword] = useState('');
  const deleteAccount = useDeleteAccount();

  return (
    <form
      className="space-y-5"
      onSubmit={event => {
        event.preventDefault();
        deleteAccount.mutate(password);
      }}
    >
      <div className="flex items-start gap-3 p-4 bg-red-50 rounded-2xl text-red-800">
        <AlertTriangle className="w-6 h-6 flex-shrink-0 text-red" />
        <div>
          <p className="font-medium mb-1">Do you want to delete your account?</p>
          <p className="text-sm">
            This can't be undone. Your personal details will be removed, your listings unpublished and your
            upcoming bookings canceled. Past chats and bookings stay visible to the other person, without your
            name. You can't delete the account while a rental is in progress.
          </p>
        </div>
      </div>
      <PasswordInput
        value={password}
        onChange={event => setPassword(event.target.value)}
        label="Your password"
        placeholder="Enter your current password"
        autoComplete="current-password"
      />
      <ErrorMessage error={deleteAccount.error} />
      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="outline" fullWidth onClick={onCancel} disabled={deleteAccount.isPending}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="danger"
          fullWidth
          icon={Trash2}
          loading={deleteAccount.isPending}
          disabled={!password}
        >
          Delete account
        </Button>
      </div>
    </form>
  );
};

export const DeleteAccount = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const closeModal = () => setIsModalOpen(false);
  return (
    <SettingsCard title="Delete account">
      <p className="text-sm text-gray-600 mb-5">
        This can't be undone. Your personal details will be removed and your listings unpublished.
      </p>
      <Button
        variant="danger"
        icon={Trash2}
        onClick={() => setIsModalOpen(true)}
        className="w-full md:w-auto"
      >
        Delete my account
      </Button>
      <Modal isOpen={isModalOpen} onClose={closeModal} title="Delete account">
        <DeleteAccountForm onCancel={closeModal} />
      </Modal>
    </SettingsCard>
  );
};
