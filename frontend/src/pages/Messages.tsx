import { useParams } from 'react-router-dom';
import { ChatList } from '../components/chat/ChatList';
import { ChatWindow } from '../components/chat/ChatWindow';
import { ErrorState } from '../components/ui/ErrorState';
import { Spinner } from '../components/ui/Spinner';
import { useChat } from '../hooks/useChats';
import { useGoBack } from '../hooks/useGoBack';
import { usePageMeta } from '../hooks/usePageMeta';

const OpenChat = ({ id }: { id: number }) => {
  const goBack = useGoBack('/messages');
  const { data: chat, isLoading, error } = useChat(id);
  if (isLoading) return <Spinner className="h-full min-h-[60vh] md:min-h-0" />;
  if (!chat) return <ErrorState title="The chat couldn't be opened" error={error} />;

  // The key resets the unsent text when another chat is opened.
  return <ChatWindow key={chat.id} chat={chat} onBack={goBack} />;
};

/** On wide screens the list and the open chat are side by side, on phones only one of them is shown. */
const Messages = () => {
  usePageMeta({
    title: 'Messages | AnyRent',
    description: 'Your chats with owners and renters.',
    noindex: true,
  });
  const { chatId } = useParams();

  return (
    // 78px is the height of the navbar.
    <div className="page-container py-4 md:py-8 md:h-[calc(100vh-78px)] md:flex md:gap-6 lg:gap-8">
      <div
        className={`md:block md:w-[300px] lg:w-[380px] flex-shrink-0 bg-white rounded-[30px] overflow-hidden max-md:-mx-4 ${chatId ? 'hidden' : ''}`}
      >
        <ChatList />
      </div>
      <div
        className={`md:block flex-1 min-w-0 md:bg-white rounded-[30px] overflow-hidden ${chatId ? '' : 'hidden'}`}
      >
        {chatId ? (
          <OpenChat id={Number(chatId)} />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500">Choose a chat</div>
        )}
      </div>
    </div>
  );
};

export default Messages;
