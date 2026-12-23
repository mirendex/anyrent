import { z } from 'zod';

/** Accepts the text formatted by PhoneInput, returns only the digits: "12125550101". */
export const phoneNumberSchema = z
  .string()
  .min(1, 'Enter your phone number')
  .regex(/^\+[\d ()-]{8,}$/, 'Enter the number with the country code')
  .transform(value => value.replace(/\D/g, ''));

export const newPasswordSchema = z.string().min(8, 'At least 8 characters');
