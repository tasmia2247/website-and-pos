# Aranya — Fashion Commerce (SRS v2.0)

Dynamic, bilingual (EN/BN) fashion e-commerce platform. This is the first-release foundation covering the **customer storefront** and the **backend API** in a monorepo, following the structure in SRS §21. Admin panel and Electron POS slot in alongside.

## Stack

| Piece            | Tech                                    |
|------------------|-----------------------------------------|
| Storefront       | React 18 + TypeScript + Vite + React Router |
| Backend API      | Node 22 + Express + TypeScript + Zod   |
| Database (dev)   | SQLite (via `better-sqlite3`)           |
| Database (prod)  | PostgreSQL (per SRS — driver swap)      |
| Auth             | JWT access + refresh                    |

Design inspiration: Aarong (categorical editorial layout) and Sapphire (minimal, type-led, product-first). Palette: ivory + warm terracotta + ink. Type: Cormorant Garamond display + Inter body (Tiro Bangla for Bangla).

## Quick start (Windows PowerShell)

```powershell
# from D:\Website and Pos
npm install
npm install --workspace=backend
npm install --workspace=frontend/customer-web

# in .env (repo root) set the first admin's password, 8 characters or more:
#   ADMIN_PASSWORD=

# initialize the dev database & seed sample products/banners/pages
npm run db:seed --workspace=backend

# run API + storefront together
npm run dev
```

Then open:

- Storefront → http://localhost:5173
- API → http://localhost:4000/api/v1/health

The seed script creates the first admin account with `ADMIN_PASSWORD` from `.env`. It clears existing data, so never run it on a live database.

## Where things live

```
frontend/customer-web/  # React storefront (this release)
frontend/admin-web/     # Admin panel (scaffold next)
frontend/pos-desktop/   # Electron POS (scaffold next)
backend/
  src/
    config/
    database/           # schema.sql, migrate.ts, seed.ts
    common/
    middleware/
    modules/            # one folder per bounded context
      auth/
      storefront/
      cart/
      orders/
      ...
```

## Features done in this slice

### Storefront
- Home with rotating hero, category grid, new arrivals, bestsellers, editorial block, newsletter.
- Product listing (per category + search + sort).
- Product detail with gallery, size/color variant selection, stock-aware chips, quantity stepper.
- Mini-cart drawer, full cart page.
- Checkout with COD & WhatsApp manual handoff (SRS §10).
- Order success page with WhatsApp link that **never** marks payment paid (BR-006).
- Bilingual EN/BN switch, preserved per session.
- Mobile menu, sticky header with scroll state, responsive grid.

### Backend
- `GET /storefront/home | /categories | /products | /products/:slug | /pages/:slug`
- `GET/POST/PATCH/DELETE /cart` with session-id header
- `POST /orders` — server-authoritative pricing, stock reservation, atomic transaction (BR-003, BR-007)
- `GET /orders/:number`
- `POST /auth/login`, `/auth/customer/register`, `/auth/customer/login`
- Zod validation, Helmet, CORS, rate limits on auth and checkout.
- SQLite schema that mirrors the SRS tables (with monetary values as integer minor units for exactness, per BR-014).

## Business rules enforced

- Server-side price calculation; client totals ignored (BR-003).
- Stock reservation at order placement, inside one DB transaction (BR-007).
- Order status and payment status independent (BR-005).
- WhatsApp click never sets payment to PAID (BR-006).
- Price snapshots on order lines (BR-011) — `unit_price`, `unit_cost_snapshot`, `product_name_snapshot`, etc.
- Payments stored with `AWAITING_MANUAL_CONFIRMATION` when WhatsApp method is used.

## Switching the database to Postgres

1. Install Postgres and create a database, e.g. `fashion_commerce`.
2. In `.env`, set `DB_DRIVER=postgres` and `DATABASE_URL=postgres://user:pass@host:5432/fashion_commerce`.
3. Port `backend/src/database/db.ts` to use `pg` (the `pg` library is already a dependency); adjust `schema.sql` (`INTEGER` → `BIGINT` for timestamps/cents, `TEXT` → `VARCHAR`/`TEXT`).

## What's next (in order of the SRS implementation plan)

1. **Admin panel** — React + TS SPA calling `/api/v1/admin/*`. Dashboard, catalogue CRUD, orders list, manual payment confirmation, inventory adjustments, GRN posting.
2. **Payment confirmation flow** — admin endpoint `POST /orders/:id/payments/manual-confirmation` with full audit log table.
3. **POS Desktop** — Electron shell reusing the API client, barcode scan + receipt print, cashier sessions.
4. **Reports** — sales, inventory valuation, COGS, profit.
5. **Postgres migration** + Docker Compose for production parity.

## Notes on compliance with SRS

- SSLCommerz / bKash / Nagad / courier APIs are explicitly **not** integrated (SRS §2.3).
- COD and WhatsApp manual are the only payment methods offered.
- All images in seed data are placeholders from Unsplash — swap for your own photography before production.
