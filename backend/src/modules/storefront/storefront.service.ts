import { db } from '../../database/db.js';

type Row = Record<string, unknown>;

export function getSettings(): Record<string, unknown> {
  const rows = db.all<{ setting_key: string; setting_value_json: string }>(
    `SELECT setting_key, setting_value_json FROM site_settings`
  );
  const out: Record<string, unknown> = {};
  for (const r of rows) out[r.setting_key] = JSON.parse(r.setting_value_json);
  return out;
}

export function getBanners() {
  return db.all<Row>(
    `SELECT id,
            eyebrow_en, eyebrow_bn,
            title_en, title_bn, subtitle_en, subtitle_bn,
            image_url, mobile_image_url,
            cta_label_en, cta_label_bn, cta_url,
            cta2_label_en, cta2_label_bn, cta2_url,
            sort_order
     FROM banners WHERE status='ACTIVE' ORDER BY sort_order ASC`
  );
}

export function getCategories() {
  return db.all<Row>(
    `SELECT id, name_en, name_bn, slug, image_key as image_url, sort_order
     FROM categories WHERE status='ACTIVE' ORDER BY sort_order ASC`
  );
}

interface ProductListRow {
  id: string; slug: string; name_en: string; name_bn: string;
  min_price: number; max_price: number; compare_price: number | null;
  image_url: string | null; category_slug: string | null;
}

export function listProducts(opts: {
  categorySlug?: string; q?: string; sort?: string; limit?: number; offset?: number;
}) {
  const { categorySlug, q, sort = 'newest', limit = 24, offset = 0 } = opts;
  const where: string[] = [`p.status='ACTIVE'`];
  const params: (string | number)[] = [];

  if (categorySlug) {
    where.push(`c.slug = ?`);
    params.push(categorySlug);
  }
  if (q) {
    where.push(`(p.name_en LIKE ? OR p.name_bn LIKE ? OR v.sku LIKE ?)`);
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const orderBy: Record<string, string> = {
    newest: 'p.created_at DESC',
    price_asc: 'min_price ASC',
    price_desc: 'min_price DESC',
    name: 'p.name_en ASC',
  };
  const orderClause = orderBy[sort] ?? orderBy.newest;

  const sql = `
    SELECT p.id, p.slug, p.name_en, p.name_bn,
           MIN(v.selling_price) AS min_price,
           MAX(v.selling_price) AS max_price,
           MAX(v.compare_at_price) AS compare_price,
           (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url,
           (SELECT c2.slug FROM product_categories pc2 JOIN categories c2 ON c2.id = pc2.category_id WHERE pc2.product_id = p.id LIMIT 1) AS category_slug
    FROM products p
    LEFT JOIN product_variants v ON v.product_id = p.id AND v.status='ACTIVE'
    LEFT JOIN product_categories pc ON pc.product_id = p.id
    LEFT JOIN categories c ON c.id = pc.category_id
    WHERE ${where.join(' AND ')}
    GROUP BY p.id
    ORDER BY ${orderClause}
    LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const items = db.all<ProductListRow>(sql, params);

  const countSql = `
    SELECT COUNT(DISTINCT p.id) AS total
    FROM products p
    LEFT JOIN product_variants v ON v.product_id = p.id AND v.status='ACTIVE'
    LEFT JOIN product_categories pc ON pc.product_id = p.id
    LEFT JOIN categories c ON c.id = pc.category_id
    WHERE ${where.join(' AND ')}`;
  const total = (db.get<{ total: number }>(countSql, params.slice(0, -2))?.total) ?? 0;

  return { items, total, limit, offset };
}

export function getProductBySlug(slug: string) {
  const product = db.get<Row>(
    `SELECT id, slug, product_code, name_en, name_bn, description_en, description_bn, brand, status, created_at
     FROM products WHERE slug = ? AND status='ACTIVE'`,
    [slug]
  );
  if (!product) return null;

  const images = db.all<Row>(
    `SELECT id, url, alt_en, alt_bn, sort_order, is_primary FROM product_images
     WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC`,
    [product.id as string]
  );

  const variants = db.all<Row>(
    `SELECT v.id, v.sku, v.size_value, v.color_value, v.selling_price, v.compare_at_price, v.status,
            COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) - COALESCE(ib.damaged_qty,0) AS available_qty
     FROM product_variants v
     LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
     WHERE v.product_id = ? AND v.status='ACTIVE'`,
    [product.id as string]
  );

  const categories = db.all<Row>(
    `SELECT c.id, c.slug, c.name_en, c.name_bn
     FROM categories c
     JOIN product_categories pc ON pc.category_id = c.id
     WHERE pc.product_id = ?`,
    [product.id as string]
  );

  return { ...product, images, variants, categories };
}

export function getHome() {
  return {
    settings: getSettings(),
    banners: getBanners(),
    categories: getCategories(),
    featured: listProducts({ limit: 8, sort: 'newest' }).items,
    newArrivals: listProducts({ limit: 4, sort: 'newest' }).items,
  };
}

export function getPage(slug: string) {
  return db.get<Row>(
    `SELECT slug, title_en, title_bn, content_en, content_bn, published_at
     FROM pages WHERE slug = ? AND status='ACTIVE'`,
    [slug]
  );
}
