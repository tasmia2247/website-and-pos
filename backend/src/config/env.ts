import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from repo root (two levels up from backend/src/config)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config(); // also try local .env

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 4000),
  DB_DRIVER: (process.env.DB_DRIVER ?? 'sqlite') as 'sqlite' | 'postgres',
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  SQLITE_PATH: process.env.SQLITE_PATH ?? './data/dev.sqlite',
  JWT_ACCESS_SECRET: required('JWT_ACCESS_SECRET', 'dev-access-secret-change-me'),
  JWT_REFRESH_SECRET: required('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me'),
  JWT_ACCESS_TTL: process.env.JWT_ACCESS_TTL ?? '15m',
  JWT_REFRESH_TTL: process.env.JWT_REFRESH_TTL ?? '7d',
  CUSTOMER_WEB_URL: process.env.CUSTOMER_WEB_URL ?? 'http://localhost:5173',
  ADMIN_WEB_URL: process.env.ADMIN_WEB_URL ?? 'http://localhost:5174',
  WHATSAPP_BUSINESS_NUMBER: process.env.WHATSAPP_BUSINESS_NUMBER ?? '8801700000000',
  CURRENCY: process.env.CURRENCY ?? 'BDT',
  DEFAULT_LANG: process.env.DEFAULT_LANG ?? 'en',
};
