import axios from 'axios';

/** Business errors look like {detail, code}, validation errors like {field: [messages]}. */
type ErrorBody = Record<string, unknown>;

function getErrorBody(error: unknown): ErrorBody | null {
  const data: unknown = axios.isAxiosError(error) ? error.response?.data : null;
  return data !== null && typeof data === 'object' ? (data as ErrorBody) : null;
}

function firstMessage(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return firstMessage(value[0]);
  if (value !== null && typeof value === 'object') return firstMessage(Object.values(value)[0]);
  return null;
}

/** Error with a text that is meant for the user. */
export class UserError extends Error {}

/** Machine-readable code of a business error, e.g. "already_in_wishlist". */
export function getErrorCode(error: unknown): string | null {
  const code = getErrorBody(error)?.code;
  return typeof code === 'string' ? code : null;
}

/** The first message of every invalid field. */
export function getFieldErrors(error: unknown): Record<string, string> {
  const body = getErrorBody(error);
  if (!body || 'detail' in body) return {};
  const entries = Object.entries(body).map(([field, value]) => [field, firstMessage(value)] as const);
  return Object.fromEntries(entries.filter((entry): entry is [string, string] => entry[1] !== null));
}

/** Text that can be shown to the user. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Try again later.'): string {
  if (error instanceof UserError) return error.message;
  if (axios.isAxiosError(error) && !error.response) {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  const body = getErrorBody(error);
  return (body && firstMessage(body.detail ?? body)) ?? fallback;
}
