import { useState } from 'react';
import { UserX } from 'lucide-react';
import { getAvatarColor, getInitials } from '../../utils/avatar';
import { getUserStatus } from '../../utils/userStatus';

interface AvatarUser {
  id: number;
  first_name: string;
  avatar_thumbnail_url: string | null;
  avatar_medium_url?: string | null;
  is_deleted?: boolean;
  last_seen?: string | null;
}

interface UserAvatarProps {
  user: AvatarUser;
  /** In pixels. */
  size: number;
  /** Green or gray dot. The user must have `last_seen`. */
  showStatus?: boolean;
  className?: string;
}

/** Picture of the user, or initials on a colored background when there is no picture. */
export const UserAvatar = ({ user, size, showStatus = false, className = '' }: UserAvatarProps) => {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  // Thumbnails are 300px wide, which is too small for a large avatar on a high density screen.
  const url = (size > 120 && user.avatar_medium_url) || user.avatar_thumbnail_url;
  const status = showStatus && !user.is_deleted ? getUserStatus(user.last_seen ?? null) : null;
  const dotSize = Math.max(8, size / 6);

  return (
    <div className={`relative flex-shrink-0 ${className}`} style={{ width: size, height: size }}>
      {user.is_deleted ? (
        <div
          className="flex h-full w-full items-center justify-center rounded-full bg-gray-300 text-gray-500"
          title="Deleted user"
        >
          <UserX size={size / 2} />
        </div>
      ) : url && url !== brokenUrl ? (
        <img
          src={url}
          alt={user.first_name}
          className="h-full w-full rounded-full object-cover"
          onError={() => setBrokenUrl(url)}
        />
      ) : (
        <div
          className="flex h-full w-full select-none items-center justify-center rounded-full font-semibold text-white"
          style={{ backgroundColor: getAvatarColor(user.id), fontSize: size * 0.4 }}
          title={user.first_name}
        >
          {getInitials(user.first_name)}
        </div>
      )}
      {status && (
        <div
          className={`absolute bottom-0 right-0 rounded-full ring-2 ring-white ${status.isOnline ? 'bg-green-main' : 'bg-gray-400'}`}
          style={{ width: dotSize, height: dotSize }}
          title={status.text}
        />
      )}
    </div>
  );
};
