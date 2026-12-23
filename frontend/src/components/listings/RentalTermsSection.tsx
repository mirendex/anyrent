import { useState } from 'react';
import { useController, useFormContext, useWatch } from 'react-hook-form';
import { Calendar, Coins } from 'lucide-react';
import { formatCount } from '../../utils/pluralize';
import { AvailabilityCalendar } from '../ui/AvailabilityCalendar';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { NumberField } from './ListingFields';
import type { ListingFormValues } from './listingFormValues';

const LONG_RENTALS = [
  { name: 'price_per_week', days: 7, suggestedDiscount: 15, placeholder: '130', maxLength: 7 },
  { name: 'price_per_month', days: 30, suggestedDiscount: 25, placeholder: '340', maxLength: 8 },
] as const;

type SuggestedPrices = Partial<
  Pick<ListingFormValues, 'price_per_day' | 'price_per_week' | 'price_per_month'>
>;

function suggestPrice(pricePerDay: string, days: number, discount: number) {
  const price = Math.round(Number(pricePerDay) * days * (1 - discount / 100));
  return price ? String(price) : '';
}

function getDiscount(price: string, pricePerDay: string, days: number) {
  const fullPrice = Number(pricePerDay) * days;
  if (!price || !fullPrice || Number(price) > fullPrice) return null;
  return Math.round(100 - (Number(price) * 100) / fullPrice);
}

export const RentalTermsSection = () => {
  const {
    control,
    setValue,
    formState: { defaultValues },
  } = useFormContext<ListingFormValues>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const values = useWatch({ control });
  const { field: blockedDates } = useController({ control, name: 'unavailable_periods' });

  const updateSuggestedPrices = (newPricePerDay: string) => {
    LONG_RENTALS.forEach(({ name, days, suggestedDiscount }) => {
      const isSuggested = (prices: SuggestedPrices = {}) =>
        prices[name] === suggestPrice(prices.price_per_day ?? '', days, suggestedDiscount);
      // A price entered by the owner stays as it is. So does an empty one if the listing was saved without it.
      if (isSuggested(values) && isSuggested(defaultValues)) {
        setValue(name, suggestPrice(newPricePerDay, days, suggestedDiscount));
      }
    });
  };

  return (
    <Card className="p-6 space-y-6">
      <h2 className="text-xl font-semibold">Rental terms</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField
          name="price_per_day"
          label="Price per day *"
          icon={Coins}
          placeholder="20"
          maxLength={6}
          deps={['price_per_week', 'price_per_month']}
          onValueChange={updateSuggestedPrices}
        />
        {LONG_RENTALS.map(({ name, days, placeholder, maxLength }) => {
          const discount = getDiscount(values[name] ?? '', values.price_per_day ?? '', days);
          return (
            <NumberField
              key={name}
              name={name}
              label={`Price for ${days} days${discount === null ? '' : ` (${discount}% off)`}`}
              icon={Coins}
              placeholder={placeholder}
              maxLength={maxLength}
            />
          );
        })}
        <NumberField name="deposit" label="Deposit (optional)" icon={Coins} placeholder="150" maxLength={8} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <NumberField
          name="min_rent_duration"
          label="Minimum days"
          icon={Calendar}
          placeholder="1"
          maxLength={4}
        />
        <NumberField
          name="max_rent_duration"
          label="Maximum days"
          icon={Calendar}
          placeholder="30"
          maxLength={4}
          deps={['min_rent_duration']}
        />
      </div>
      <Button variant="outline" fullWidth onClick={() => setIsCalendarOpen(true)}>
        {blockedDates.value.length > 0
          ? `Blocked dates: ${formatCount(blockedDates.value.length, 'period')}`
          : 'Block dates'}
      </Button>

      <Modal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        title="Dates when nobody can rent the item"
      >
        <AvailabilityCalendar ranges={blockedDates.value} onChange={blockedDates.onChange} />
        <Button fullWidth className="mt-6" onClick={() => setIsCalendarOpen(false)}>
          Done
        </Button>
      </Modal>
    </Card>
  );
};
