import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodEffects } from 'zod';

type Schema = AnyZodObject | ZodEffects<AnyZodObject>;

export const validateBody =
  (schema: Schema) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse(req.body);
    req.body = parsed;
    next();
  };

export const validateQuery =
  (schema: Schema) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse(req.query);
    (req as Request & { validatedQuery?: unknown }).validatedQuery = parsed;
    next();
  };
