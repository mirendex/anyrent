import { useState } from 'react';
import { Archive, CheckCircle } from 'lucide-react';
import { ListingCard } from '../../components/listings/ListingCard';
import { MobileProfileHeader } from '../../components/profile/MobileProfileHeader';
import { ListingCardSkeleton } from '../../components/skeletons/ListingCardSkeleton';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { useMyItems } from '../../hooks/useItems';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { Item } from '../../types';

/** Public now or as soon as the check is over. */
const isActive = (item: Item) => item.is_published || !!item.check;

const TABS = [
  {
    label: 'Active',
    icon: CheckCircle,
    isActive: true,
    emptyTitle: 'You have no active listings.',
  },
  {
    label: 'Unpublished',
    icon: Archive,
    isActive: false,
    emptyTitle: 'You have no unpublished listings.',
  },
];

const Listings = ({ tab }: { tab: (typeof TABS)[number] }) => {
  const { data: items, error, refetch } = useMyItems();

  if (items) {
    const visibleItems = items
      .filter(item => isActive(item) === tab.isActive)
      // The ones that wait for something come first, the rest keep their order.
      .sort((a, b) => Number(!!b.check) - Number(!!a.check));
    return visibleItems.length > 0 ? (
      visibleItems.map(item => <ListingCard key={item.id} item={item} />)
    ) : (
      <EmptyState icon={tab.icon} title={tab.emptyTitle} />
    );
  }
  if (error) return <ErrorState title="Your listings couldn't be loaded" error={error} onRetry={refetch} />;
  return Array.from({ length: 3 }, (_, index) => <ListingCardSkeleton key={index} />);
};

const ListingsManagement = () => {
  usePageMeta({
    title: 'My listings | AnyRent',
    description: 'The items you rent out on AnyRent.',
    noindex: true,
  });
  const [activeTab, setActiveTab] = useState(TABS[0]);

  return (
    <>
      <MobileProfileHeader title="My listings" />
      <Card className="p-4 md:p-6 min-h-[calc(100vh-14rem)] md:min-h-0">
        <h1 className="hidden md:block text-2xl font-bold mb-6">My listings</h1>
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-100 pb-4">
          {TABS.map(tab => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setActiveTab(tab)}
              aria-pressed={tab === activeTab}
              className={`px-3 py-1.5 rounded-full text-sm flex items-center gap-1.5 transition-colors ${
                tab === activeTab
                  ? 'bg-purple-main text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
        <div className="space-y-4">
          <Listings tab={activeTab} />
        </div>
      </Card>
    </>
  );
};

export default ListingsManagement;
