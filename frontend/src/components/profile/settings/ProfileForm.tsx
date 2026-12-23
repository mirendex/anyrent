import { Controller, useForm } from 'react-hook-form';
import { useCities } from '../../../hooks/useCatalogOptions';
import { useUpdateMyProfile } from '../../../hooks/useProfile';
import type { UserProfile } from '../../../types';
import { Button } from '../../ui/Button';
import { ErrorMessage } from '../../ui/ErrorMessage';
import { Input } from '../../ui/Input';
import { SearchableSelect } from '../../ui/Select';
import { Textarea } from '../../ui/Textarea';
import { SettingsCard } from './SettingsCard';
import { SuccessMessage } from './SuccessMessage';

const MAX_NAME_LENGTH = 255;

export const ProfileForm = ({ profile }: { profile: UserProfile }) => {
  const { data: cities } = useCities();
  const update = useUpdateMyProfile();
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm({
    defaultValues: {
      first_name: profile.first_name,
      last_name: profile.last_name,
      city_id: String(profile.city?.id ?? ''),
      bio: profile.bio,
    },
  });

  return (
    <SettingsCard title="Personal details">
      <form
        className="space-y-4"
        onSubmit={handleSubmit(values =>
          update.mutate(
            { ...values, city_id: values.city_id ? Number(values.city_id) : null },
            { onSuccess: () => reset(values) },
          ),
        )}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            {...register('first_name')}
            label="First name"
            maxLength={MAX_NAME_LENGTH}
            autoComplete="given-name"
          />
          <Input
            {...register('last_name')}
            label="Last name"
            maxLength={MAX_NAME_LENGTH}
            autoComplete="family-name"
          />
        </div>
        <Controller
          control={control}
          name="city_id"
          render={({ field: { value, onChange, ref } }) => (
            <SearchableSelect
              ref={ref}
              label="City"
              value={value}
              onChange={onChange}
              options={cities}
              placeholder="Choose a city"
              isClearable
            />
          )}
        />
        <Textarea {...register('bio')} label="About you" />
        <ErrorMessage error={update.error} />
        {update.isSuccess && !isDirty && <SuccessMessage>Saved</SuccessMessage>}
        <Button type="submit" loading={update.isPending} className="w-full md:w-auto">
          Save changes
        </Button>
      </form>
    </SettingsCard>
  );
};
