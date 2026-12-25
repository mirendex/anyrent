import type { Item } from '../../types';

const CHECK_BADGES = {
  checking: { label: 'Checking', style: 'bg-purple-50 text-purple-main' },
  needs_changes: { label: 'Needs changes', style: 'bg-amber-100 text-amber-800' },
  in_review: { label: 'In review', style: 'bg-purple-50 text-purple-main' },
};

const getBadge = (item: Item) => {
  if (item.is_published) return { label: 'Published', style: 'bg-green-light/20 text-green-dark' };
  if (item.check) return CHECK_BADGES[item.check.status];
  return { label: 'Unpublished', style: 'bg-gray-100 text-gray-500' };
};

export const ListingStatusBadge = ({ item }: { item: Item }) => {
  const { label, style } = getBadge(item);
  return <span className={`rounded-full text-sm px-2 py-0.5 whitespace-nowrap ${style}`}>{label}</span>;
};
