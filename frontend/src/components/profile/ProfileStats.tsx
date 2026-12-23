import { CheckCheck, Package, Star } from 'lucide-react';
import type { PublicUserProfile } from '../../types';
import { formatCount, pluralize } from '../../utils/pluralize';

export const ProfileStats = ({ profile }: { profile: PublicUserProfile }) => {
  const {
    active_listings_count: listings,
    total_transactions: deals,
    average_rating: rating,
    reviews_count: reviews,
  } = profile;

  const stats = [
    {
      icon: Package,
      color: 'text-purple-main',
      value: listings,
      label: pluralize(listings, 'active listing'),
    },
    {
      icon: CheckCheck,
      color: 'text-green-main',
      value: deals,
      label: pluralize(deals, 'completed rental'),
    },
    {
      icon: Star,
      color: 'text-yellow-400',
      value: rating ? rating.toFixed(1) : '—',
      label: reviews > 0 ? formatCount(reviews, 'review') : 'Average rating',
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-3 md:gap-4">
      {stats.map(({ icon: Icon, color, value, label }) => (
        <div key={color} className="p-3 md:p-4 bg-gray-50 rounded-lg text-center">
          <Icon className={`w-5 h-5 md:w-6 md:h-6 mx-auto mb-1.5 ${color}`} />
          <div className="text-lg md:text-xl font-bold text-content-main">{value}</div>
          <div className="text-xs md:text-sm text-gray-600 leading-tight">{label}</div>
        </div>
      ))}
    </div>
  );
};
