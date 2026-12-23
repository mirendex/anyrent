import { useRef } from 'react';
import { useChatMessages } from '../../hooks/useChatMessages';
import type { Chat } from '../../types';
import { ErrorState } from '../ui/ErrorState';
import { Spinner } from '../ui/Spinner';
import { ChatHeader } from './ChatHeader';
import { ChatInput } from './ChatInput';
import { MessageList } from './MessageList';

interface ChatWindowProps {
  chat: Chat;
  onBack: () => void;
  isSupport?: boolean;
}

/** An open chat. Takes the whole screen on phones and the height of its container on wide screens. */
export const ChatWindow = ({ chat, onBack, isSupport = false }: ChatWindowProps) => {
  const { data, messages, outgoing, error, refetch, send, retry } = useChatMessages(chat.id);
  const listRef = useRef<HTMLDivElement>(null);
  const isParticipantGone = chat.other_participant?.is_deleted ?? true;

  const handleSend = (text: string, files: File[]) => {
    send(text, files);
    // The zero position of the reversed list is its bottom.
    listRef.current?.scrollTo({ top: 0 });
  };

  let content = <Spinner className="flex-1" />;
  if (data) {
    content = <MessageList ref={listRef} messages={messages} outgoing={outgoing} onRetry={retry} />;
  } else if (error) {
    content = (
      <div className="flex-1 overflow-y-auto">
        <ErrorState title="The chat couldn't be loaded" error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background md:static md:h-full md:bg-white">
      <ChatHeader chat={chat} isSupport={isSupport} onBack={onBack} />
      {content}
      <ChatInput
        onSend={handleSend}
        disabledReason={isParticipantGone ? 'This person has deleted their account' : undefined}
      />
    </div>
  );
};
