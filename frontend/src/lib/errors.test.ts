import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorCode, getErrorMessage, getFieldErrors, UserError } from './errors';

const makeError = (data?: unknown) =>
  new AxiosError(
    'Request failed',
    undefined,
    undefined,
    undefined,
    data ? ({ data } as AxiosResponse) : undefined,
  );

describe('getErrorMessage', () => {
  it.each([
    [
      'business error',
      makeError({ detail: 'These dates are taken.', code: 'booking_conflict' }),
      'These dates are taken.',
    ],
    ['validation error', makeError({ name: ['This field is required.'] }), 'This field is required.'],
    ['HTML instead of JSON', makeError('<h1>502</h1>'), 'Fallback text'],
    ['no connection', makeError(), "Couldn't reach the server. Check your connection and try again."],
    ['error for the user', new UserError('Not allowed.'), 'Not allowed.'],
    ['bug in the code', new TypeError('x is undefined'), 'Fallback text'],
  ])('%s', (_name, error, expected) => {
    expect(getErrorMessage(error, 'Fallback text')).toBe(expected);
  });
});

it('getFieldErrors returns the first message of every field', () => {
  expect(getFieldErrors(makeError({ name: ['One', 'Two'], city_id: ['Three'] }))).toEqual({
    name: 'One',
    city_id: 'Three',
  });
  expect(getFieldErrors(makeError({ detail: 'No', code: 'x' }))).toEqual({});
});

it('getErrorCode', () => {
  expect(getErrorCode(makeError({ detail: 'No', code: 'self_chat' }))).toBe('self_chat');
  expect(getErrorCode(new Error('x'))).toBeNull();
});
