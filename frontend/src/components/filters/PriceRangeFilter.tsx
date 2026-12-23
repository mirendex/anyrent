import { useEffect, useState } from 'react';
import { Input } from '../ui/Input';

const TYPING_DELAY = 500;

interface PriceInputProps {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}

/** Applies the price when the user stops typing or leaves the field. */
const PriceInput = ({ label, value, onChange }: PriceInputProps) => {
  const appliedText = value?.toString() ?? '';
  const [text, setText] = useState(appliedText);

  // The filter has been changed outside: with the "reset" button or by going back.
  const [previousAppliedText, setPreviousAppliedText] = useState(appliedText);
  if (appliedText !== previousAppliedText) {
    setPreviousAppliedText(appliedText);
    setText(appliedText);
  }

  useEffect(() => {
    if (text === appliedText) return;
    const timer = setTimeout(() => onChange(text ? Number(text) : undefined), TYPING_DELAY);
    return () => clearTimeout(timer);
  }, [text, appliedText, onChange]);

  return (
    <Input
      inputMode="numeric"
      placeholder={label}
      aria-label={`Price per day: ${label.toLowerCase()}`}
      value={text}
      onChange={event => setText(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''))}
      onBlur={() => {
        if (text !== appliedText) onChange(text ? Number(text) : undefined);
      }}
    />
  );
};

interface PriceRangeFilterProps {
  min: number | undefined;
  max: number | undefined;
  onChange: (changes: { min_price?: number } | { max_price?: number }) => void;
}

export const PriceRangeFilter = ({ min, max, onChange }: PriceRangeFilterProps) => (
  <div>
    <h3 className="text-sm font-medium mb-2">Price per day ($)</h3>
    <div className="grid grid-cols-2 gap-2">
      <PriceInput label="From" value={min} onChange={min_price => onChange({ min_price })} />
      <PriceInput label="To" value={max} onChange={max_price => onChange({ max_price })} />
    </div>
  </div>
);
