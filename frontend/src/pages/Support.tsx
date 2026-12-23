import { useLocation, useNavigate } from 'react-router-dom';
import { ChatWindow } from '../components/chat/ChatWindow';
import { ErrorState } from '../components/ui/ErrorState';
import { Spinner } from '../components/ui/Spinner';
import { useSupportChat } from '../hooks/useChats';
import { usePageMeta } from '../hooks/usePageMeta';

const Support = () => {
  usePageMeta({
    title: 'Support | AnyRent',
    description: 'Contact AnyRent support.',
    noindex: true,
  });

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: chat, error, refetch } = useSupportChat();
  const isInProfile = pathname.startsWith('/profile');

  let content = <Spinner className="h-full min-h-[300px]" />;
  if (chat) {
    content = <ChatWindow chat={chat} onBack={() => navigate('/profile')} isSupport />;
  } else if (error) {
    content = <ErrorState title="The support chat couldn't be opened" error={error} onRetry={refetch} />;
  }

  return (
    <div className={isInProfile ? '' : 'page-container px-0 md:px-8 md:py-8'}>
      <div className="md:h-[calc(100vh-130px)] md:bg-white rounded-[30px] overflow-hidden">{content}</div>
    </div>
  );
};

export default Support;
