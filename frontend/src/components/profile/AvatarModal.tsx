import { useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { useUpdateMyProfile } from '../../hooks/useProfile';
import type { UserProfile } from '../../types';
import { compressImage } from '../../utils/images';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Modal } from '../ui/Modal';
import { UserAvatar } from '../ui/UserAvatar';

const PREVIEW_SIZE = 144;
const ACCEPT = { 'image/jpeg': [], 'image/png': [], 'image/webp': [], 'image/gif': [] };

interface AvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
}

const AvatarForm = ({ profile, onClose }: Omit<AvatarModalProps, 'isOpen'>) => {
  const [file, setFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const previewUrl = useObjectUrl(file);
  const update = useUpdateMyProfile();

  const { getRootProps, getInputProps, open, isDragActive, fileRejections } = useDropzone({
    accept: ACCEPT,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    onDropAccepted: async ([image]) => {
      setIsCompressing(true);
      setFile(await compressImage(image));
      setIsCompressing(false);
    },
  });

  const save = (picture: File | null) => update.mutate({ profile_picture: picture }, { onSuccess: onClose });

  return (
    <div className="space-y-6">
      <div
        {...getRootProps()}
        className={`flex flex-col items-center gap-4 p-8 rounded-xl border-2 border-dashed transition-colors ${
          isDragActive ? 'border-purple-main bg-purple-50' : 'border-gray-300'
        }`}
      >
        <input {...getInputProps()} />
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Preview"
            className="rounded-full object-cover"
            style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
          />
        ) : (
          <UserAvatar user={{ ...profile, id: profile.user.id }} size={PREVIEW_SIZE} />
        )}
        <Button variant="ghost" size="sm" icon={Camera} onClick={open} loading={isCompressing}>
          {file ? 'Choose another' : 'Upload a photo'}
        </Button>
        <p className={`text-xs ${fileRejections.length > 0 ? 'text-red' : 'text-gray-500'}`}>
          JPG, PNG, GIF or WebP
        </p>
      </div>

      <ErrorMessage error={update.error} />

      <div className="flex justify-end gap-3">
        {profile.avatar_url && !file && (
          <Button
            variant="ghost"
            icon={Trash2}
            onClick={() => save(null)}
            loading={update.isPending}
            className="mr-auto text-red"
          >
            Delete photo
          </Button>
        )}
        <Button
          onClick={() => save(file)}
          disabled={!file || isCompressing}
          loading={!!file && update.isPending}
        >
          Save
        </Button>
      </div>
    </div>
  );
};

export const AvatarModal = ({ isOpen, onClose, profile }: AvatarModalProps) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Profile photo">
    <AvatarForm profile={profile} onClose={onClose} />
  </Modal>
);
