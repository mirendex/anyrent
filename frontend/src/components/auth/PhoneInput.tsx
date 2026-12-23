import type { ComponentProps } from 'react';
import { Input } from '../ui/Input';
import { formatPhone } from '../../utils/phone';

export const PhoneInput = ({ onChange, ...props }: ComponentProps<typeof Input>) => (
  <Input
    label="Phone number"
    placeholder="+1 (212) 555-0101"
    type="tel"
    autoComplete="tel"
    onChange={event => {
      const { target } = event;
      // A new value moves the caret to the end, but it must stay where the user is typing.
      const caret = formatPhone(target.value.slice(0, target.selectionStart ?? undefined)).length;
      target.value = formatPhone(target.value);
      target.setSelectionRange(caret, caret);
      onChange?.(event);
    }}
    {...props}
  />
);
