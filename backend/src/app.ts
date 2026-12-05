import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';
import { ok } from './common/response.js';

import storefrontRoutes from './modules/storefront/storefront.routes.js';
import cartRoutes from './modules/cart/cart.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import uploadsRoutes from './modules/uploads/uploads.routes.js';

export function buildApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin: [env.CUSTOMER_WEB_URL, env.ADMIN_WEB_URL, 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  }));
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan('dev'));

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });
  const checkoutLimiter = rateLimit({ windowMs: 60 * 1000, max: 20 });

  app.get('/api/v1/health', (_req, res) => ok(res, { status: 'ok', env: env.NODE_ENV }));
  app.use('/api/v1/auth', authLimiter, authRoutes);
  app.use('/api/v1/storefront', storefrontRoutes);
  app.use('/api/v1/cart', cartRoutes);
  app.use('/api/v1/orders', checkoutLimiter, ordersRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/uploads', uploadsRoutes);

  // Serve uploaded files statically (dev; in prod use object storage per SRS).
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), {
    maxAge: '7d',
    fallthrough: true,
  }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
