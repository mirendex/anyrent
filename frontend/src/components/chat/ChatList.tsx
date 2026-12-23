import { useChats } from '../../hooks/useChats';
import { ChatListSkeleton } from '../skeletons/ChatListSkeleton';
import { ErrorState } from '../ui/ErrorState';
import { ChatListItem } from './ChatListItem';

const Chats = () => {
  const { data: chats, error, refetch } = useChats();
  if (chats?.length) return chats.map(chat => <ChatListItem key={chat.id} chat={chat} />);
  if (chats) return <p className="p-4 text-center text-gray-500">You have no chats yet.</p>;
  if (error) return <ErrorState title="Your chats couldn't be loaded" error={error} onRetry={refetch} />;
  return <ChatListSkeleton />;
};

export const ChatList = () => (
  <div className="h-full flex flex-col">
    <h1 className="p-4 border-b text-xl font-bold">Messages</h1>
    <div className="flex-1 overflow-y-auto">
      <Chats />
    </div>
  </div>
);
