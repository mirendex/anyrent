import { useState, type Ref } from 'react';
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Field,
  Label,
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from '@headlessui/react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  id: number;
  name: string;
}

export interface SelectProps {
  label: string;
  /** Id of the selected option as a string, empty when nothing is selected. */
  value: string;
  onChange: (value: string) => void;
  /** Undefined while the options are loading. The field is disabled when there are none. */
  options: SelectOption[] | undefined;
  placeholder: string;
  /** Adds an option that clears the value. */
  isClearable?: boolean;
  error?: string;
}

const LABEL_STYLE = 'block text-sm font-medium text-content-main mb-1';
const OPTION_STYLE = 'px-3 py-2 text-sm rounded-lg cursor-pointer data-[focus]:bg-gray-100';
const OPTIONS_STYLE = `z-40 p-2 bg-white rounded-[30px] shadow-lg outline-none animate-slide-down
  [--anchor-gap:0.5rem] [--anchor-max-height:16rem]`;

const getControlStyle = (error?: string) =>
  `w-full h-[46px] pl-4 pr-10 rounded-full border-2 outline-none text-left truncate transition-colors
  placeholder:text-content-dop disabled:bg-gray-100 disabled:cursor-not-allowed
  ${error ? 'border-red focus:border-red' : 'border-gray-300 focus:border-purple-main'}`;

const getName = (options: SelectOption[] | undefined, value: string) =>
  options?.find(option => String(option.id) === value)?.name ?? '';

const Chevron = () => <ChevronDown className="h-5 w-5 text-gray-400" />;

/** Dropdown list. */
export const Select = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  isClearable = false,
  error,
  ref,
}: SelectProps & { ref?: Ref<HTMLButtonElement> }) => {
  const selectedName = getName(options, value);
  return (
    <Field disabled={!options?.length}>
      <Label className={LABEL_STYLE}>{label}</Label>
      <Listbox value={value} onChange={onChange}>
        <div className="relative">
          <ListboxButton ref={ref} className={getControlStyle(error)}>
            {selectedName || <span className="text-content-dop">{options ? placeholder : 'Loading...'}</span>}
          </ListboxButton>
          <span className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <Chevron />
          </span>
        </div>
        <ListboxOptions anchor="bottom" modal={false} className={`${OPTIONS_STYLE} w-[var(--button-width)]`}>
          {options?.map(({ id, name }) => (
            <ListboxOption key={id} value={String(id)} className={OPTION_STYLE}>
              {name}
            </ListboxOption>
          ))}
          {isClearable && (
            <ListboxOption value="" className={`${OPTION_STYLE} text-gray-500`}>
              (None)
            </ListboxOption>
          )}
        </ListboxOptions>
      </Listbox>
      {error && <p className="mt-1 text-sm text-red">{error}</p>}
    </Field>
  );
};

/** Dropdown list with a search, for long lists. */
export const SearchableSelect = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  isClearable = false,
  error,
  ref,
}: SelectProps & { ref?: Ref<HTMLInputElement> }) => {
  const [query, setQuery] = useState('');
  const foundOptions = options?.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Field disabled={!options?.length}>
      <Label className={LABEL_STYLE}>{label}</Label>
      <Combobox
        immediate
        value={value}
        // Null means that the text of the field was erased.
        onChange={(newValue: string | null) => onChange(newValue ?? '')}
        onClose={() => setQuery('')}
      >
        <div className="relative">
          <ComboboxInput
            ref={ref}
            autoComplete="off"
            displayValue={(selected: string) => getName(options, selected)}
            placeholder={options ? placeholder : 'Loading...'}
            onChange={event => setQuery(event.target.value)}
            className={getControlStyle(error)}
          />
          <ComboboxButton className="absolute right-4 top-1/2 -translate-y-1/2" aria-label="Show the list">
            <Chevron />
          </ComboboxButton>
        </div>
        <ComboboxOptions anchor="bottom" className={`${OPTIONS_STYLE} w-[var(--input-width)]`}>
          {foundOptions?.map(({ id, name }) => (
            <ComboboxOption key={id} value={String(id)} className={OPTION_STYLE}>
              {name}
            </ComboboxOption>
          ))}
          {foundOptions?.length === 0 && <p className="px-3 py-2 text-sm text-gray-500">Nothing found</p>}
          {isClearable && (
            <ComboboxOption value="" className={`${OPTION_STYLE} text-gray-500`}>
              (None)
            </ComboboxOption>
          )}
        </ComboboxOptions>
      </Combobox>
      {error && <p className="mt-1 text-sm text-red">{error}</p>}
    </Field>
  );
};
