import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError, fail } from '../common/response.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    return fail(res, 422, 'Validation failed', err.flatten());
  }
  if (err instanceof HttpError) {
    return fail(res, err.status, err.message, err.details);
  }
  console.error('Unhandled error:', err);
  return fail(res, 500, 'Internal server error');
}

export function notFound(_req: Request, res: Response) {
  return fail(res, 404, 'Route not found');
}
