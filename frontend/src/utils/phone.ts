/**
 * Formats an international number while it is being typed. Numbers of the US and Canada are grouped,
 * "12125550101" becomes "+1 (212) 555-0101", for other countries only the plus sign is added.
 */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 15);
  if (!digits) return value.startsWith('+') ? '+' : '';
  if (!digits.startsWith('1') || digits.length > 11) return `+${digits}`;

  const number = digits.slice(1);
  let result = '+1';
  if (number.length > 0) result += ` (${number.slice(0, 3)}`;
  if (number.length > 3) result += `) ${number.slice(3, 6)}`;
  if (number.length > 6) result += `-${number.slice(6)}`;
  return result;
}
