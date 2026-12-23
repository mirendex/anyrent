import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';
import { expect, it } from 'vitest';
import { EMPTY_LISTING, type ListingFormValues } from './listingFormValues';
import { RentalTermsSection } from './RentalTermsSection';

const Form = ({ values }: { values?: Partial<ListingFormValues> }) => (
  <FormProvider {...useForm({ defaultValues: { ...EMPTY_LISTING, ...values } })}>
    <RentalTermsSection />
  </FormProvider>
);

it.each([
  ['a new listing gets prices with a discount', undefined, '2975'],
  ['a listing saved without discounts stays without them', { price_per_day: '400' }, ''],
])('%s', async (_name, values, weekPrice) => {
  const user = userEvent.setup();
  render(<Form values={values} />);
  const dayPrice = screen.getByLabelText('Price per day *');
  await user.clear(dayPrice);
  await user.type(dayPrice, '500');
  expect(screen.getByLabelText(/Price for 7 days/)).toHaveValue(weekPrice);
});
