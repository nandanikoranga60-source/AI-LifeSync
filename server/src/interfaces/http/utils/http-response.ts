import type { Response } from 'express';

/** Standard success envelope: { data, message? }. Mirrors the client's ApiEnvelope<T>. */
export function ok<T>(res: Response, data: T, message?: string, status = 200): Response {
  return res.status(status).json({ data, ...(message ? { message } : {}) });
}

export function created<T>(res: Response, data: T, message?: string): Response {
  return ok(res, data, message, 201);
}
