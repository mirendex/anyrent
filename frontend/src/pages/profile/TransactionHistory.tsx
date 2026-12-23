import { useLocation, useSearchParams } from 'react-router-dom';
import { Archive, Bell, Calendar, Clock, type LucideIcon } from 'lucide-react';
import { BookingCard } from '../../components/bookings/BookingCard';
import { getBookingTab, type BookingTab } from '../../components/bookings/bookingRules';
import { MobileProfileHeader } from '../../components/profile/MobileProfileHeader';
import { BookingCardSkeleton } from '../../components/skeletons/BookingCardSkeleton';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { useBookings } from '../../hooks/useBookings';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useCurrentUser } from '../../stores/authStore';
import type { Booking } from '../../types';

type Role = 'renter' | 'owner';

const ROLES: { id: Role; label: string }[] = [
  { id: 'renter', label: 'Renting' },
  { id: 'owner', label: 'Renting out' },
];

const TABS: { id: BookingTab; label: string; icon: LucideIcon; emptyText: Record<Role, string> }[] = [
  {
    id: 'requests',
    label: 'Requests',
    icon: Bell,
    emptyText: { renter: 'You have no open requests.', owner: 'No requests to answer.' },
  },
  {
    id: 'upcoming',
    label: 'Upcoming',
    icon: Calendar,
    emptyText: { renter: 'You have no upcoming rentals.', owner: 'You have no upcoming bookings.' },
  },
  {
    id: 'active',
    label: 'In progress',
    icon: Clock,
    emptyText: {
      renter: "You aren't renting anything right now.",
      owner: 'None of your items are rented out right now.',
    },
  },
  {
    id: 'archive',
    label: 'Past',
    icon: Archive,
    emptyText: { renter: 'You have no past rentals.', owner: 'You have no past rentals.' },
  },
];

const RoleSwitch = ({
  activeRole,
  requestsCount,
  onChange,
}: {
  activeRole: Role;
  requestsCount: number;
  onChange: (role: Role) => void;
}) => (
  <div className="mb-4 grid grid-cols-2 rounded-full bg-gray-100 p-1 md:mb-0 md:w-80">
    {ROLES.map(({ id, label }) => (
      <button
        key={id}
        type="button"
        onClick={() => onChange(id)}
        aria-pressed={id === activeRole}
        className={`flex h-10 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors ${
          id === activeRole ? 'bg-white text-purple-main shadow-sm' : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        {label}
        {id === 'owner' && requestsCount > 0 && (
          <span
            className="rounded-full bg-purple-main px-1.5 py-0.5 text-xs text-white"
            title="Requests waiting for your answer"
          >
            {requestsCount}
          </span>
        )}
      </button>
    ))}
  </div>
);

interface TabsProps {
  activeTab: BookingTab;
  counts: Record<BookingTab, number>;
  onChange: (tab: BookingTab) => void;
}

const Tabs = ({ activeTab, counts, onChange }: TabsProps) => (
  <div className="mb-6 flex gap-4 border-b border-gray-200 overflow-x-auto scrollbar-hide lg:gap-6">
    {TABS.map(({ id, label, icon: Icon }) => {
      const isActive = id === activeTab;
      return (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={isActive}
          className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors lg:gap-2 lg:px-1 ${
            isActive
              ? 'border-purple-main text-purple-main'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          <Icon size={16} className="hidden lg:block" />
          {label}
          {id !== 'archive' && counts[id] > 0 && (
            <span
              className={`px-1.5 py-0.5 text-xs rounded-full ${
                isActive ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {counts[id]}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

/** Bookings of the user. The things they rent and the things they rent out are never in one list. */
const TransactionHistory = () => {
  usePageMeta({
    title: 'Bookings | AnyRent',
    description: 'Things you rent and things you rent out.',
    noindex: true,
  });

  const userId = useCurrentUser()?.id;
  const { key: locationKey } = useLocation();
  const [params, setParams] = useSearchParams();
  const { data: bookings, error, refetch } = useBookings();

  if (!userId) return null;
  if (error && !bookings) {
    return <ErrorState title="Your bookings couldn't be loaded" error={error} onRetry={refetch} />;
  }

  const getRole = (booking: Booking): Role => (booking.owner_id === userId ? 'owner' : 'renter');
  const getBookings = (role: Role, tab: BookingTab) =>
    bookings?.filter(booking => getRole(booking) === role && getBookingTab(booking) === tab) ?? [];

  // Notifications link to a booking, its side and tab are opened.
  const linkedBooking = bookings?.find(booking => booking.id === Number(params.get('booking_id')));
  const incomingRequestsCount = getBookings('owner', 'requests').length;
  const activeRole = linkedBooking
    ? getRole(linkedBooking)
    : (ROLES.find(({ id }) => id === params.get('role'))?.id ??
      (incomingRequestsCount > 0 ? 'owner' : 'renter'));
  const counts = {
    requests: getBookings(activeRole, 'requests').length,
    upcoming: getBookings(activeRole, 'upcoming').length,
    active: getBookings(activeRole, 'active').length,
    archive: getBookings(activeRole, 'archive').length,
  };
  const activeTab = linkedBooking
    ? getBookingTab(linkedBooking)
    : (TABS.find(tab => tab.id === params.get('tab')) ?? TABS.find(tab => counts[tab.id] > 0) ?? TABS[0]).id;
  const visibleBookings = getBookings(activeRole, activeTab);
  const { icon, emptyText } = TABS.find(tab => tab.id === activeTab)!;

  const showBookings = (filters: { role: Role; tab?: BookingTab }) =>
    setParams(filters, { replace: true, preventScrollReset: true });

  return (
    <>
      <MobileProfileHeader title="Bookings" />
      <Card className="p-4 md:p-6 min-h-[600px] md:min-h-0">
        <div className="md:mb-4 md:flex md:items-center md:justify-between md:gap-6">
          <h1 className="hidden md:block text-2xl font-bold">Bookings</h1>
          <RoleSwitch
            activeRole={activeRole}
            requestsCount={incomingRequestsCount}
            onChange={role => showBookings({ role })}
          />
        </div>
        <Tabs
          activeTab={activeTab}
          counts={counts}
          onChange={tab => showBookings({ role: activeRole, tab })}
        />

        <div className="space-y-4">
          {!bookings && [1, 2, 3].map(number => <BookingCardSkeleton key={number} />)}
          {bookings && visibleBookings.length === 0 && (
            <EmptyState icon={icon} title={emptyText[activeRole]} />
          )}
          {visibleBookings.map(booking => {
            const isLinked = booking === linkedBooking;
            return (
              <BookingCard
                // Another click on the same link must scroll to the card and open the form again.
                key={isLinked ? locationKey : booking.id}
                booking={booking}
                userId={userId}
                isHighlighted={isLinked}
                isReviewFormOpenInitially={isLinked && params.get('action') === 'review'}
              />
            );
          })}
        </div>
      </Card>
    </>
  );
};

export default TransactionHistory;
