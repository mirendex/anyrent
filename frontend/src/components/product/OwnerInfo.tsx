import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MessageCircle, Star } from 'lucide-react';
import { useOpenChat } from '../../hooks/useChats';
import { usePublicProfile } from '../../hooks/useProfile';
import { useCurrentUser } from '../../stores/authStore';
import type { Item } from '../../types';
import { formatCount } from '../../utils/pluralize';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Skeleton } from '../ui/Skeleton';
import { UserAvatar } from '../ui/UserAvatar';

/** Owner of the listing with the button that opens a chat. */
export const OwnerInfo = ({ item }: { item: Item }) => {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: owner, isPending, error } = usePublicProfile(item.owner);
  const openChat = useOpenChat();
  const profileUrl = `/public-profiles/${item.owner}`;

  const handleContact = () => {
    if (!user) {
      navigate('/auth', { state: { from: pathname } });
      return;
    }
    openChat.mutate(
      { item: item.id, recipient: item.owner },
      { onSuccess: chat => navigate(`/messages/${chat.id}`) },
    );
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Owner</h2>
      {isPending && <Skeleton height="4rem" />}
      <ErrorMessage error={error} />
      {owner && (
        <div className="flex items-center gap-4">
          <Link to={profileUrl}>
            <UserAvatar user={owner} size={64} showStatus />
          </Link>
          <div>
            <Link to={profileUrl} className="font-semibold text-lg hover:text-purple-main transition-colors">
              {owner.first_name}
            </Link>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 mt-1">
              {owner.reviews_count > 0 && (
                <>
                  <span className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                    {owner.average_rating.toFixed(1)}
                  </span>
                  <span>{formatCount(owner.reviews_count, 'review')}</span>
                </>
              )}
              <span>{formatCount(owner.active_listings_count, 'listing')}</span>
            </div>
          </div>
        </div>
      )}
      {item.owner !== user?.id && (
        <Button
          variant="outline"
          icon={MessageCircle}
          fullWidth
          loading={openChat.isPending}
          onClick={handleContact}
        >
          Message the owner
        </Button>
      )}
      <ErrorMessage error={openChat.error} />
    </div>
  );
};
