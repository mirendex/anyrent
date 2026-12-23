import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { useCurrentUser } from '../../stores/authStore';
import type { Chat, Item } from '../../types';
import { getUserStatus } from '../../utils/userStatus';
import { UserAvatar } from '../ui/UserAvatar';
import { ChatItemPhoto } from './ChatItemPhoto';

const ItemLink = ({ item, children }: { item: Item; children: ReactNode }) => {
  const user = useCurrentUser();
  // Only the owner can open an archived listing.
  const isAvailable = item.is_published || item.owner === user?.id;
  return isAvailable ? (
    <Link to={`/product/${item.id}`} className="hover:text-purple-main transition-colors">
      {children}
    </Link>
  ) : (
    <span className="text-gray-500">{children}</span>
  );
};

const Participant = ({ user }: { user: NonNullable<Chat['other_participant']> }) => (
  <div className="flex items-center gap-2 mt-1">
    <UserAvatar user={user} size={32} showStatus />
    {user.is_deleted ? (
      <span className="text-sm text-gray-500 italic truncate">{user.first_name}</span>
    ) : (
      <div className="flex flex-col min-w-0">
        <Link
          to={`/public-profiles/${user.id}`}
          className="text-sm font-medium text-gray-800 truncate hover:text-purple-main"
        >
          {user.first_name}
        </Link>
        <span className="text-xs text-gray-500">{getUserStatus(user.last_seen).text}</span>
      </div>
    )}
  </div>
);

interface ChatHeaderProps {
  chat: Chat;
  isSupport: boolean;
  onBack: () => void;
}

export const ChatHeader = ({ chat, isSupport, onBack }: ChatHeaderProps) => {
  const { item_details: item, other_participant: participant } = chat;
  return (
    <header className="flex-shrink-0 p-3 border-b border-gray-200 flex items-center gap-3 bg-white">
      <button
        type="button"
        onClick={onBack}
        className="md:hidden p-1.5 -ml-1 hover:bg-gray-50 rounded-full"
        aria-label="Back"
      >
        <ArrowLeft size={20} className="text-gray-500" />
      </button>

      {isSupport ? (
        <>
          <MessageSquare className="w-6 h-6 text-purple-main flex-shrink-0" />
          <h1 className="text-lg font-semibold">Support</h1>
        </>
      ) : (
        <>
          {item ? (
            <ItemLink item={item}>
              <ChatItemPhoto item={item} />
            </ItemLink>
          ) : (
            <ChatItemPhoto item={null} />
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">
              {item ? <ItemLink item={item}>{item.name}</ItemLink> : 'Listing removed'}
            </div>
            {participant && <Participant user={participant} />}
          </div>
        </>
      )}
    </header>
  );
};
