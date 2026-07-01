/** Consistent JSON helpers for the API route handlers. */

export interface ApiError {
  error: { code: string; message: string };
}

export function jsonError(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } } satisfies ApiError, { status });
}

export function jsonOk<T>(data: T, status = 200): Response {
  return Response.json(data, { status });
}
