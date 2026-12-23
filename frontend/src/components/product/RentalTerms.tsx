import type { Item } from '../../types';
import { formatCount } from '../../utils/pluralize';
import { formatPrice, getMinRentalDays } from '../../utils/rentalPrice';

const Term = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="font-medium">{value}</dd>
  </div>
);

export const RentalTerms = ({ item }: { item: Item }) => (
  <>
    <h2 className="text-lg font-semibold mb-4">Rental terms</h2>
    <dl className="grid grid-cols-2 gap-4">
      <Term label="Minimum rental" value={formatCount(getMinRentalDays(item), 'day')} />
      {!!item.max_rent_duration && (
        <Term label="Maximum rental" value={formatCount(item.max_rent_duration, 'day')} />
      )}
      {!!item.deposit && <Term label="Deposit" value={formatPrice(item.deposit)} />}
    </dl>
  </>
);
