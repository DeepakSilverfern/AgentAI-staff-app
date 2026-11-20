/** Thrown by query functions so screens can tell "not found at this property" (404) from other failures. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const isNotFound = (err: unknown) => err instanceof ApiError && err.status === 404;

/**
 * Error for a failed mutation, carrying the backend's own message ({ error: { message } }) when it sent one,
 * e.g. "Rules use {petMaxKg} but no parameter has that key". Falls back to `fallback`.
 */
export function apiError(status: number, body: unknown, fallback: string): ApiError {
  const message = (body as { error?: { message?: unknown } } | null | undefined)?.error?.message;
  return new ApiError(status, typeof message === 'string' && message ? message : fallback);
}

/** An openapi-fetch result's data, or an ApiError with the backend's message (or `fallback`). */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }, fallback: string): T {
  const { data, error, response } = result;
  if (error !== undefined || data === undefined) throw apiError(response.status, error, fallback);
  return data;
}
