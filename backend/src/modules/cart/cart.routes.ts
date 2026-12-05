import { Router } from 'express';
import { z } from 'zod';
import * as service from './cart.service.js';
import { ok } from '../../common/response.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../common/response.js';

const router = Router();

function session(req: import('express').Request): string {
  const key = (req.headers['x-session-id'] as string) || (req.query.sid as string | undefined);
  if (!key) throw new HttpError(400, 'Missing x-session-id header');
  return key;
}

router.get('/', (req, res) => ok(res, service.getCart(session(req))));

router.post(
  '/items',
  validateBody(z.object({ variantId: z.string().min(1), quantity: z.number().int().min(1).max(50) })),
  (req, res) => ok(res, service.addItem(session(req), req.body.variantId, req.body.quantity))
);

router.patch(
  '/items/:id',
  validateBody(z.object({ quantity: z.number().int().min(0).max(50) })),
  (req, res) => ok(res, service.updateItem(session(req), req.params.id, req.body.quantity))
);

router.delete('/items/:id', (req, res) => ok(res, service.removeItem(session(req), req.params.id)));

export default router;
