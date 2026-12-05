import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import { db } from '../../database/db.js';
import { ok, created, HttpError } from '../../common/response.js';
import { validateBody } from '../../middleware/validate.js';
import { signAccess, signRefresh } from '../../middleware/auth.js';

const router = Router();

router.post(
  '/login',
  validateBody(z.object({ email: z.string().email().optional(), mobile: z.string().optional(), password: z.string().min(1) })),
  (req, res) => {
    const { email, mobile, password } = req.body as { email?: string; mobile?: string; password: string };
    const row = db.get<{ id: string; name: string; password_hash: string; status: string }>(
      email
        ? `SELECT id, name, password_hash, status FROM users WHERE email = ?`
        : `SELECT id, name, password_hash, status FROM users WHERE mobile = ?`,
      [email ?? mobile!]
    );
    if (!row || row.status !== 'ACTIVE') throw new HttpError(401, 'Invalid credentials');
    if (!bcrypt.compareSync(password, row.password_hash)) throw new HttpError(401, 'Invalid credentials');
    const payload = { sub: row.id, type: 'staff' as const, name: row.name };
    return ok(res, {
      accessToken: signAccess(payload),
      refreshToken: signRefresh(payload),
      user: { id: row.id, name: row.name },
    });
  }
);

router.post(
  '/customer/register',
  validateBody(z.object({
    name: z.string().min(2), mobile: z.string().min(6),
    email: z.string().email().optional(), password: z.string().min(6),
  })),
  (req, res) => {
    const { name, mobile, email, password } = req.body;
    const existing = db.get(`SELECT id FROM customers WHERE mobile = ?`, [mobile]);
    if (existing) throw new HttpError(409, 'Mobile number already registered');
    const id = nanoid(12);
    db.run(
      `INSERT INTO customers (id, name, mobile, email, password_hash, status) VALUES (?,?,?,?,?,?)`,
      [id, name, mobile, email ?? null, bcrypt.hashSync(password, 10), 'ACTIVE']
    );
    const payload = { sub: id, type: 'customer' as const, name };
    return created(res, {
      accessToken: signAccess(payload),
      refreshToken: signRefresh(payload),
      customer: { id, name, mobile },
    });
  }
);

router.post(
  '/customer/login',
  validateBody(z.object({ mobile: z.string().min(6), password: z.string().min(1) })),
  (req, res) => {
    const { mobile, password } = req.body;
    const row = db.get<{ id: string; name: string; password_hash: string | null; status: string }>(
      `SELECT id, name, password_hash, status FROM customers WHERE mobile = ?`, [mobile]
    );
    if (!row || row.status !== 'ACTIVE' || !row.password_hash) throw new HttpError(401, 'Invalid credentials');
    if (!bcrypt.compareSync(password, row.password_hash)) throw new HttpError(401, 'Invalid credentials');
    const payload = { sub: row.id, type: 'customer' as const, name: row.name };
    return ok(res, {
      accessToken: signAccess(payload),
      refreshToken: signRefresh(payload),
      customer: { id: row.id, name: row.name },
    });
  }
);

export default router;
