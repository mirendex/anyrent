import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { Tag } from 'lucide-react';
import { useCategories, useCities, useDistricts, useSubcategories } from '../../hooks/useCatalogOptions';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import type { SelectOption } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { SelectField } from './ListingFields';
import type { ListingFormValues } from './listingFormValues';
import { PhotoUpload } from './PhotoUpload';

/** Placeholder of a list that depends on another field. */
function getDependentPlaceholder(
  isParentSelected: boolean,
  options: SelectOption[] | undefined,
  texts: { noParent: string; noOptions: string; default: string },
) {
  if (!isParentSelected) return texts.noParent;
  return options?.length === 0 ? texts.noOptions : texts.default;
}

export const MainInfoSection = () => {
  const {
    control,
    register,
    setValue,
    formState: { errors },
  } = useFormContext<ListingFormValues>();
  const [categoryId, cityId] = useWatch({ control, name: ['category', 'city_id'] });

  const { data: categories } = useCategories();
  const { data: allSubcategories } = useSubcategories();
  const { data: cities } = useCities();
  const { data: cityDistricts } = useDistricts(Number(cityId) || undefined);
  const subcategories = categoryId
    ? allSubcategories?.filter(({ category }) => category === Number(categoryId))
    : [];
  const districts = cityId ? cityDistricts : [];

  return (
    <Card className="p-6 space-y-6">
      <h2 className="text-xl font-semibold">About the item</h2>
      <Input
        {...register('name')}
        label="Title *"
        icon={Tag}
        placeholder="For example: Cordless drill with two batteries"
        error={errors.name?.message}
      />
      <Controller
        control={control}
        name="images"
        render={({ field, fieldState }) => (
          <PhotoUpload
            ref={field.ref}
            photos={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Textarea
        {...register('description')}
        label="Description *"
        placeholder="Describe the item, its condition and what comes with it"
        error={errors.description?.message}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SelectField
          name="category"
          label="Category *"
          placeholder="Choose a category"
          options={categories}
          onValueChange={() => setValue('subcategory', '')}
        />
        <SelectField
          name="subcategory"
          label="Subcategory"
          placeholder={getDependentPlaceholder(!!categoryId, subcategories, {
            noParent: 'Choose a category first',
            noOptions: 'No subcategories',
            default: 'Choose a subcategory',
          })}
          options={subcategories}
          isClearable
        />
        <SelectField
          name="city_id"
          label="City *"
          placeholder="Choose a city"
          options={cities}
          onValueChange={() => setValue('district_id', '')}
        />
        <SelectField
          name="district_id"
          label="Neighborhood"
          placeholder={getDependentPlaceholder(!!cityId, districts, {
            noParent: 'Choose a city first',
            noOptions: 'No neighborhoods in this city',
            default: 'Choose a neighborhood',
          })}
          options={districts}
          isClearable
          isSearchable
        />
      </div>
    </Card>
  );
};
