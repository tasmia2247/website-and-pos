import { Response } from 'express';
import { nanoid } from 'nanoid';

export function ok<T>(res: Response, data: T, message = 'OK') {
  return res.json({ success: true, data, message, meta: { requestId: nanoid(10) } });
}

export function created<T>(res: Response, data: T, message = 'Created') {
  return res.status(201).json({ success: true, data, message, meta: { requestId: nanoid(10) } });
}

export function fail(res: Response, status: number, message: string, details?: unknown) {
  return res.status(status).json({ success: false, message, details, meta: { requestId: nanoid(10) } });
}

export class HttpError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
