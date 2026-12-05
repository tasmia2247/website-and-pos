import { Router } from 'express';
import { z } from 'zod';
import * as service from './orders.service.js';
import { ok, created, fail } from '../../common/response.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../common/response.js';

const router = Router();

const placeOrderSchema = z.object({
  customerName: z.string().min(2),
  customerMobile: z.string().min(6),
  address: z.object({
    address_line: z.string().min(2),
    area: z.string().optional(),
    city: z.string().optional(),
    district: z.string().min(2),
    postal_code: z.string().optional(),
    note: z.string().optional(),
  }),
  paymentMethod: z.enum(['COD', 'WHATSAPP_MANUAL']),
});

router.post('/', validateBody(placeOrderSchema), (req, res) => {
  const sessionKey = (req.headers['x-session-id'] as string) || '';
  if (!sessionKey) throw new HttpError(400, 'Missing x-session-id header');
  const result = service.placeOrder({ sessionKey, ...req.body });
  return created(res, result);
});

router.get('/:number', (req, res) => {
  const order = service.getOrder(req.params.number);
  if (!order) return fail(res, 404, 'Order not found');
  return ok(res, order);
});

export default router;
