import { AlertTriangle, Loader2, UserSearch } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useItemPublication } from '../../hooks/useItems';
import type { Item, ListingCheck } from '../../types';
import { ErrorMessage } from '../ui/ErrorMessage';

const ACTION_STYLE = 'font-semibold text-purple-main hover:text-purple-dark disabled:opacity-70';

const Problems = ({ check }: { check: ListingCheck }) => (
  <>
    <p className="font-semibold">Change this to publish the listing</p>
    {check.note && <p className="mt-1 whitespace-pre-line break-words">{check.note}</p>}
    <ul className="mt-1 space-y-1">
      {check.findings.map(({ type, title, detail }, index) => (
        <li key={`${type}-${index}`} className="break-words">
          <span className="font-medium">{title}.</span> {detail}
        </li>
      ))}
    </ul>
  </>
);

interface CheckNoticeProps {
  item: Item;
  /** Off where the page already has a way to edit the listing. */
  withEditLink?: boolean;
  className?: string;
}

/** Tells the owner why the listing is not public yet and what to do. Shows nothing when there is no check. */
export const CheckNotice = ({ item, withEditLink = false, className = '' }: CheckNoticeProps) => {
  const { mutate: changePublication, isPending, error } = useItemPublication(item.id);
  const { check } = item;
  if (!check) return null;

  if (check.status !== 'needs_changes') {
    const isChecking = check.status === 'checking';
    const Icon = isChecking ? Loader2 : UserSearch;
    return (
      <p
        className={`flex items-start gap-2 rounded-2xl bg-purple-50 px-4 py-3 text-sm text-content-main ${className}`}
      >
        <Icon
          className={`h-5 w-5 flex-shrink-0 text-purple-main ${isChecking ? 'animate-spin motion-reduce:animate-none' : ''}`}
        />
        {isChecking
          ? 'We are checking the text and the photos. The listing will appear on the site right after that.'
          : 'Our moderator will look at this listing before it appears on the site.'}
      </p>
    );
  }

  return (
    <div className={`rounded-2xl bg-gray-100 px-4 py-3 text-sm text-content-main ${className}`}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-5 w-5 flex-shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <Problems check={check} />
          {/* Above the link that covers the whole card. */}
          <div className="relative mt-2 flex w-fit flex-wrap gap-x-5 gap-y-1">
            {withEditLink && (
              <Link to={`/edit/${item.id}`} className={ACTION_STYLE}>
                Edit listing
              </Link>
            )}
            {check.can_ask_a_person && (
              <button
                type="button"
                onClick={() => changePublication('ask_a_person')}
                disabled={isPending}
                className={ACTION_STYLE}
              >
                Everything is correct, ask a moderator
              </button>
            )}
          </div>
        </div>
      </div>
      <ErrorMessage error={error} className="mt-3" />
    </div>
  );
};
