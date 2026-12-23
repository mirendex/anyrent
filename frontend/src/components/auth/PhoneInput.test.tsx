import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { PhoneInput } from './PhoneInput';

it('keeps the caret in place when the middle of the number is edited', async () => {
  const user = userEvent.setup();
  render(<PhoneInput defaultValue="+1 (212) 555-0101" />);
  const input = screen.getByLabelText<HTMLInputElement>('Phone number');
  await user.type(input, '{Backspace}5', { initialSelectionStart: 7, initialSelectionEnd: 7 });
  expect(input).toHaveValue('+1 (215) 555-0101');
  expect(input.selectionStart).toBe(7);
});
