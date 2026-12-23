import { useController, useFormContext } from 'react-hook-form';
import type { LucideIcon } from 'lucide-react';
import { Input } from '../ui/Input';
import { SearchableSelect, Select, type SelectProps } from '../ui/Select';
import type { ListingFormValues } from './listingFormValues';

type FieldName = Exclude<keyof ListingFormValues, 'images' | 'unavailable_periods'>;

interface NumberFieldProps {
  name: FieldName;
  label: string;
  icon: LucideIcon;
  placeholder: string;
  maxLength: number;
  /** Fields that must be validated again when this one changes. */
  deps?: FieldName[];
  onValueChange?: (value: string) => void;
}

/** Text field of the listing form that accepts only digits. */
export const NumberField = ({ name, deps, onValueChange, ...props }: NumberFieldProps) => {
  const { control } = useFormContext<ListingFormValues>();
  const { field, fieldState } = useController({ name, control, rules: { deps } });
  return (
    <Input
      {...props}
      {...field}
      inputMode="numeric"
      error={fieldState.error?.message}
      onChange={event => {
        const value = event.target.value.replace(/\D/g, '');
        field.onChange(value);
        onValueChange?.(value);
      }}
    />
  );
};

interface SelectFieldProps extends Omit<SelectProps, 'value' | 'onChange' | 'error'> {
  name: FieldName;
  isSearchable?: boolean;
  onValueChange?: (value: string) => void;
}

/** Dropdown list of the listing form. */
export const SelectField = ({ name, isSearchable, onValueChange, ...props }: SelectFieldProps) => {
  const { control } = useFormContext<ListingFormValues>();
  const { field, fieldState } = useController({ name, control });
  const Component = isSearchable ? SearchableSelect : Select;
  return (
    <Component
      {...props}
      ref={field.ref}
      value={field.value}
      error={fieldState.error?.message}
      onChange={value => {
        if (value === field.value) return;
        field.onChange(value);
        onValueChange?.(value);
      }}
    />
  );
};
