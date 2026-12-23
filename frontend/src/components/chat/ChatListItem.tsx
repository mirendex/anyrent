import { NavLink } from 'react-router-dom';
import { useCurrentUser } from '../../stores/authStore';
import type { Chat } from '../../types';
import { formatShortDate } from '../../utils/dates';
import { getUserStatus } from '../../utils/userStatus';
import { UserAvatar } from '../ui/UserAvatar';
import { ChatItemPhoto } from './ChatItemPhoto';

export const ChatListItem = ({ chat }: { chat: Chat }) => {
  const user = useCurrentUser();
  const { item_details: item, other_participant: participant, last_message_details: lastMessage } = chat;

  return (
    <NavLink
      to={`/messages/${chat.id}`}
      className={({ isActive }) =>
        `flex gap-3 p-4 border-b hover:bg-gray-50 transition-colors ${isActive ? 'bg-gray-50' : ''}`
      }
    >
      <ChatItemPhoto item={item} />
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <span className="font-semibold text-sm truncate">{item?.name ?? 'Listing removed'}</span>
          {lastMessage && (
            <span className="text-xs text-gray-400 whitespace-nowrap mt-0.5">
              {formatShortDate(lastMessage.created_at)}
            </span>
          )}
        </div>

        {participant && (
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <UserAvatar user={participant} size={20} showStatus />
            <span className={`truncate ${participant.is_deleted ? 'text-gray-500 italic' : ''}`}>
              {participant.first_name}
            </span>
            {!participant.is_deleted && (
              <span className="ml-auto whitespace-nowrap text-gray-500">
                {getUserStatus(participant.last_seen).text}
              </span>
            )}
          </div>
        )}

        {lastMessage && (
          <div className="flex items-center justify-between gap-2">
            <p
              className={`text-sm truncate ${lastMessage.is_unread ? 'text-gray-900 font-medium' : 'text-gray-500'}`}
            >
              {lastMessage.sender_id === user?.id && 'You: '}
              {lastMessage.content}
            </p>
            {lastMessage.is_unread && (
              <span
                className="flex-shrink-0 w-2.5 h-2.5 rounded-full bg-indicator"
                role="img"
                aria-label="Unread"
              />
            )}
          </div>
        )}
      </div>
    </NavLink>
  );
};
