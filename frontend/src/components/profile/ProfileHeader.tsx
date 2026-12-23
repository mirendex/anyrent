import { useState } from 'react';
import { Edit2 } from 'lucide-react';
import type { UserProfile } from '../../types';
import { UserAvatar } from '../ui/UserAvatar';
import { AvatarModal } from './AvatarModal';

/** Picture, name and email of the current user. */
export const ProfileHeader = ({ profile }: { profile: UserProfile }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  return (
    <div className="text-center mb-6">
      <div className="relative w-24 mx-auto mb-4">
        <UserAvatar user={{ ...profile, id: profile.user.id }} size={96} />
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md hover:bg-gray-50 transition-colors"
          aria-label="Change profile photo"
        >
          <Edit2 className="w-4 h-4 text-gray-600" />
        </button>
      </div>
      <h2 className="text-xl font-semibold break-words">{profile.first_name || 'No name'}</h2>
      <p className="text-gray-500 break-words">{profile.user.email}</p>
      <AvatarModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} profile={profile} />
    </div>
  );
};
