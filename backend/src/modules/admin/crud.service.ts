// Full CRUD for products, variants, images and categories.
// Kept separate from admin.service.ts to keep each file readable.

import { db } from '../../database/db.js';
import { nanoid } from 'nanoid';
import { HttpError } from '../../common/response.js';

type Row = Record<string, unknown>;

function slugify(s: string): string {
  return s.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

// ===============================================================
//  PRODUCTS
// ===============================================================
export interface ProductInput {
  name_en: string;
  name_bn?: string | null;
  description_en?: string | null;
  description_bn?: string | null;
  slug?: string;
  brand?: string | null;
  product_code?: string | null;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  seo_title?: string | null;
  seo_description?: string | null;
  category_ids?: string[];
}

export function createProduct(input: ProductInput) {
  if (!input.name_en || input.name_en.trim().length < 2) {
    throw new HttpError(422, 'name_en is required (min 2 chars)');
  }

  const id = nanoid(12);
  let slug = input.slug?.trim() || slugify(input.name_en);
  // ensure unique slug
  while (db.get(`SELECT id FROM products WHERE slug = ?`, [slug])) {
    slug = `${slug}-${nanoid(4).toLowerCase()}`;
  }
  const code = input.product_code?.trim() || ('P-' + id.slice(0, 6).toUpperCase());
  const now = Date.now();

  return db.transaction(() => {
    db.run(
      `INSERT INTO products (id, product_code, name_en, name_bn, description_en, description_bn, slug, brand, status, seo_title, seo_description, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id, code, input.name_en.trim(), input.name_bn?.trim() ?? null,
        input.description_en ?? null, input.description_bn ?? null,
        slug, input.brand ?? null, input.status ?? 'DRAFT',
        input.seo_title ?? null, input.seo_description ?? null,
        now, now,
      ]
    );
    if (input.category_ids?.length) {
      for (const cid of input.category_ids) {
        db.run(`INSERT INTO product_categories (product_id, category_id) VALUES (?,?)`, [id, cid]);
      }
    }
    return getProductDetail(id);
  });
}

export function updateProduct(id: string, input: Partial<ProductInput>) {
  const existing = db.get<{ id: string; slug: string }>(`SELECT id, slug FROM products WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Product not found');

  const fields: string[] = [];
  const params: (string | number | null)[] = [];
  function set<K extends keyof ProductInput>(col: string, key: K) {
    if (input[key] !== undefined) { fields.push(`${col} = ?`); params.push(input[key] as string | number | null); }
  }
  set('name_en', 'name_en');
  set('name_bn', 'name_bn');
  set('description_en', 'description_en');
  set('description_bn', 'description_bn');
  set('brand', 'brand');
  set('product_code', 'product_code');
  set('status', 'status');
  set('seo_title', 'seo_title');
  set('seo_description', 'seo_description');

  if (input.slug !== undefined) {
    let newSlug = input.slug.trim() || existing.slug;
    if (newSlug !== existing.slug) {
      while (db.get(`SELECT id FROM products WHERE slug = ? AND id <> ?`, [newSlug, id])) {
        newSlug = `${newSlug}-${nanoid(4).toLowerCase()}`;
      }
      fields.push('slug = ?'); params.push(newSlug);
    }
  }

  return db.transaction(() => {
    if (fields.length > 0) {
      fields.push('updated_at = ?'); params.push(Date.now());
      params.push(id);
      db.run(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, params);
    }
    if (input.category_ids) {
      db.run(`DELETE FROM product_categories WHERE product_id = ?`, [id]);
      for (const cid of input.category_ids) {
        db.run(`INSERT INTO product_categories (product_id, category_id) VALUES (?,?)`, [id, cid]);
      }
    }
    return getProductDetail(id);
  });
}

export function archiveProduct(id: string) {
  const existing = db.get(`SELECT id FROM products WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Product not found');
  db.run(`UPDATE products SET status='ARCHIVED', updated_at = ? WHERE id = ?`, [Date.now(), id]);
  return { id, status: 'ARCHIVED' };
}

export function deleteProduct(id: string) {
  // Hard-delete only allowed if no orders reference the product (SRS §8.2).
  const used = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM order_items WHERE product_id = ?`, [id]);
  if (used && used.c > 0) {
    throw new HttpError(409, 'Product has order history; archive it instead of deleting.');
  }
  return db.transaction(() => {
    db.run(`DELETE FROM product_images WHERE product_id = ?`, [id]);
    db.run(`DELETE FROM product_categories WHERE product_id = ?`, [id]);
    // Delete variants and their inventory (dev convenience; production would guard this).
    const variantIds = db.all<{ id: string }>(`SELECT id FROM product_variants WHERE product_id = ?`, [id]).map(v => v.id);
    for (const vid of variantIds) {
      const stockUsed = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM stock_movements WHERE variant_id = ?`, [vid]);
      if (stockUsed && stockUsed.c > 0) {
        throw new HttpError(409, 'Variant has stock movement history; archive the product instead.');
      }
      db.run(`DELETE FROM inventory_balances WHERE variant_id = ?`, [vid]);
      db.run(`DELETE FROM product_variants WHERE id = ?`, [vid]);
    }
    db.run(`DELETE FROM products WHERE id = ?`, [id]);
    return { id, deleted: true };
  });
}

export function getProductDetail(id: string) {
  const product = db.get<Row>(`SELECT * FROM products WHERE id = ?`, [id]);
  if (!product) throw new HttpError(404, 'Product not found');
  const variants = db.all<Row>(
    `SELECT v.id, v.sku, v.barcode, v.size_value, v.color_value, v.cost_price, v.selling_price,
            v.compare_at_price, v.reorder_level, v.status,
            COALESCE(ib.on_hand_qty,0) AS on_hand,
            COALESCE(ib.reserved_qty,0) AS reserved,
            COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) - COALESCE(ib.damaged_qty,0) AS available
     FROM product_variants v
     LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
     WHERE v.product_id = ?
     ORDER BY v.size_value ASC, v.color_value ASC`,
    [id]
  );
  const images = db.all<Row>(
    `SELECT id, url, alt_en, alt_bn, sort_order, is_primary
     FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC`,
    [id]
  );
  const categories = db.all<Row>(
    `SELECT c.id, c.slug, c.name_en, c.name_bn
     FROM categories c JOIN product_categories pc ON pc.category_id = c.id
     WHERE pc.product_id = ?`,
    [id]
  );
  return { ...product, variants, images, categories };
}

// ===============================================================
//  VARIANTS
// ===============================================================
export interface VariantInput {
  sku?: string;
  barcode?: string | null;
  size_value?: string | null;
  color_value?: string | null;
  cost_price?: number;
  selling_price: number;
  compare_at_price?: number | null;
  reorder_level?: number;
  status?: 'ACTIVE' | 'ARCHIVED';
  initial_stock?: number;
}

function activeWarehouseId(): string {
  const w = db.get<{ id: string }>(`SELECT id FROM warehouses WHERE status='ACTIVE' LIMIT 1`);
  if (!w) throw new HttpError(500, 'No active warehouse configured');
  return w.id;
}

export function createVariant(productId: string, input: VariantInput, actorId: string) {
  if (input.selling_price == null || input.selling_price < 0) {
    throw new HttpError(422, 'selling_price is required and must be ≥ 0');
  }
  const product = db.get<{ id: string; slug: string }>(`SELECT id, slug FROM products WHERE id = ?`, [productId]);
  if (!product) throw new HttpError(404, 'Product not found');

  const id = nanoid(12);
  let sku = input.sku?.trim();
  if (!sku) {
    sku = `${product.slug.toUpperCase().slice(0, 6)}-${(input.size_value ?? 'X').toUpperCase()}-${(input.color_value ?? 'X').slice(0, 3).toUpperCase()}-${id.slice(0, 4).toUpperCase()}`;
  }
  // SKU must be unique
  if (db.get(`SELECT id FROM product_variants WHERE sku = ?`, [sku])) {
    throw new HttpError(409, `SKU "${sku}" already exists`);
  }

  return db.transaction(() => {
    db.run(
      `INSERT INTO product_variants (id, product_id, sku, barcode, size_value, color_value,
         cost_price, selling_price, compare_at_price, reorder_level, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id, productId, sku, input.barcode ?? null,
        input.size_value ?? null, input.color_value ?? null,
        input.cost_price ?? 0, input.selling_price,
        input.compare_at_price ?? null,
        input.reorder_level ?? 5,
        input.status ?? 'ACTIVE',
      ]
    );
    const wh = activeWarehouseId();
    const initial = input.initial_stock ?? 0;
    db.run(
      `INSERT INTO inventory_balances (id, warehouse_id, variant_id, on_hand_qty, reserved_qty, damaged_qty) VALUES (?,?,?,?,0,0)`,
      [nanoid(12), wh, id, initial]
    );
    if (initial > 0) {
      db.run(
        `INSERT INTO stock_movements (id, warehouse_id, variant_id, movement_type, quantity, reason, created_by)
         VALUES (?,?,?,?,?,?,?)`,
        [nanoid(12), wh, id, 'ADJUSTMENT_IN', initial, 'Initial stock on variant creation', actorId]
      );
    }
    return { id, sku };
  });
}

export function updateVariant(id: string, input: Partial<VariantInput>) {
  const existing = db.get<{ id: string; sku: string }>(`SELECT id, sku FROM product_variants WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Variant not found');

  const fields: string[] = [];
  const params: (string | number | null)[] = [];
  function set<K extends keyof VariantInput>(col: string, key: K) {
    if (input[key] !== undefined) {
      fields.push(`${col} = ?`);
      params.push(input[key] as string | number | null);
    }
  }
  if (input.sku !== undefined && input.sku !== existing.sku) {
    if (db.get(`SELECT id FROM product_variants WHERE sku = ? AND id <> ?`, [input.sku, id])) {
      throw new HttpError(409, `SKU "${input.sku}" already exists`);
    }
    fields.push('sku = ?'); params.push(input.sku);
  }
  set('barcode', 'barcode');
  set('size_value', 'size_value');
  set('color_value', 'color_value');
  set('cost_price', 'cost_price');
  set('selling_price', 'selling_price');
  set('compare_at_price', 'compare_at_price');
  set('reorder_level', 'reorder_level');
  set('status', 'status');
  if (fields.length === 0) return { id, changed: false };
  params.push(id);
  db.run(`UPDATE product_variants SET ${fields.join(', ')} WHERE id = ?`, params);
  return { id, changed: true };
}

export function deleteVariant(id: string) {
  const usedInOrders = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM order_items WHERE variant_id = ?`, [id]);
  if (usedInOrders && usedInOrders.c > 0) {
    throw new HttpError(409, 'Variant has order history; archive it instead of deleting.');
  }
  const usedInStock = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM stock_movements WHERE variant_id = ?`, [id]);
  if (usedInStock && usedInStock.c > 0) {
    throw new HttpError(409, 'Variant has stock movement history; archive it instead of deleting.');
  }
  return db.transaction(() => {
    db.run(`DELETE FROM inventory_balances WHERE variant_id = ?`, [id]);
    db.run(`DELETE FROM product_variants WHERE id = ?`, [id]);
    return { id, deleted: true };
  });
}

// ===============================================================
//  PRODUCT IMAGES
// ===============================================================
export function addProductImage(
  productId: string,
  input: { url: string; alt_en?: string; alt_bn?: string; is_primary?: boolean }
) {
  const product = db.get(`SELECT id FROM products WHERE id = ?`, [productId]);
  if (!product) throw new HttpError(404, 'Product not found');
  if (!/^https?:\/\//i.test(input.url)) throw new HttpError(422, 'URL must start with http(s)://');

  const id = nanoid(12);
  const sortOrder = (db.get<{ m: number }>(
    `SELECT COALESCE(MAX(sort_order), -1) + 1 AS m FROM product_images WHERE product_id = ?`,
    [productId]
  )?.m) ?? 0;

  return db.transaction(() => {
    if (input.is_primary) {
      db.run(`UPDATE product_images SET is_primary = 0 WHERE product_id = ?`, [productId]);
    }
    db.run(
      `INSERT INTO product_images (id, product_id, variant_id, url, alt_en, alt_bn, sort_order, is_primary)
       VALUES (?,?,?,?,?,?,?,?)`,
      [id, productId, null, input.url, input.alt_en ?? null, input.alt_bn ?? null, sortOrder, input.is_primary ? 1 : 0]
    );
    return { id };
  });
}

export function deleteProductImage(id: string) {
  const existing = db.get(`SELECT id FROM product_images WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Image not found');
  db.run(`DELETE FROM product_images WHERE id = ?`, [id]);
  return { id, deleted: true };
}

export function setPrimaryImage(id: string) {
  const row = db.get<{ product_id: string }>(`SELECT product_id FROM product_images WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, 'Image not found');
  return db.transaction(() => {
    db.run(`UPDATE product_images SET is_primary = 0 WHERE product_id = ?`, [row.product_id]);
    db.run(`UPDATE product_images SET is_primary = 1 WHERE id = ?`, [id]);
    return { id };
  });
}

// ===============================================================
//  CATEGORIES
// ===============================================================
export interface CategoryInput {
  name_en: string;
  name_bn?: string | null;
  slug?: string;
  parent_id?: string | null;
  image_key?: string | null;
  sort_order?: number;
  status?: 'ACTIVE' | 'ARCHIVED';
}

export function createCategory(input: CategoryInput) {
  if (!input.name_en || input.name_en.trim().length < 2) {
    throw new HttpError(422, 'name_en is required');
  }
  const id = nanoid(12);
  let slug = input.slug?.trim() || slugify(input.name_en);
  while (db.get(`SELECT id FROM categories WHERE slug = ?`, [slug])) {
    slug = `${slug}-${nanoid(4).toLowerCase()}`;
  }
  const nextOrder = (db.get<{ m: number }>(`SELECT COALESCE(MAX(sort_order), 0) + 1 AS m FROM categories`)?.m) ?? 1;
  db.run(
    `INSERT INTO categories (id, parent_id, name_en, name_bn, slug, image_key, sort_order, status)
     VALUES (?,?,?,?,?,?,?,?)`,
    [
      id, input.parent_id ?? null, input.name_en.trim(), input.name_bn?.trim() ?? null,
      slug, input.image_key ?? null, input.sort_order ?? nextOrder, input.status ?? 'ACTIVE',
    ]
  );
  return { id, slug };
}

export function updateCategory(id: string, input: Partial<CategoryInput>) {
  const existing = db.get<{ id: string; slug: string }>(`SELECT id, slug FROM categories WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Category not found');
  const fields: string[] = [];
  const params: (string | number | null)[] = [];
  function set<K extends keyof CategoryInput>(col: string, key: K) {
    if (input[key] !== undefined) { fields.push(`${col} = ?`); params.push(input[key] as string | number | null); }
  }
  set('name_en', 'name_en');
  set('name_bn', 'name_bn');
  set('parent_id', 'parent_id');
  set('image_key', 'image_key');
  set('sort_order', 'sort_order');
  set('status', 'status');
  if (input.slug !== undefined && input.slug !== existing.slug) {
    let newSlug = input.slug.trim() || existing.slug;
    while (db.get(`SELECT id FROM categories WHERE slug = ? AND id <> ?`, [newSlug, id])) {
      newSlug = `${newSlug}-${nanoid(4).toLowerCase()}`;
    }
    fields.push('slug = ?'); params.push(newSlug);
  }
  if (fields.length === 0) return { id, changed: false };
  params.push(id);
  db.run(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, params);
  return { id, changed: true };
}

export function deleteCategory(id: string, opts: { force?: boolean } = {}) {
  const exists = db.get<{ id: string }>(`SELECT id FROM categories WHERE id = ?`, [id]);
  if (!exists) throw new HttpError(404, 'Category not found');

  const inUseCount = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM product_categories WHERE category_id = ?`, [id])?.c ?? 0;
  const childCount = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM categories WHERE parent_id = ?`, [id])?.c ?? 0;

  if (!opts.force) {
    if (inUseCount > 0) {
      throw new HttpError(409, `Category is used by ${inUseCount} product(s). Archive it, or pass force=true to detach and delete.`, {
        code: 'CATEGORY_IN_USE',
        product_count: inUseCount,
        child_count: childCount,
      });
    }
    if (childCount > 0) {
      throw new HttpError(409, `Category has ${childCount} sub-categor${childCount === 1 ? 'y' : 'ies'}. Delete or move them first.`, {
        code: 'CATEGORY_HAS_CHILDREN',
        product_count: inUseCount,
        child_count: childCount,
      });
    }
  }

  // Sub-categories are a schema integrity issue; refuse even with force.
  if (childCount > 0) {
    throw new HttpError(409, `Category has ${childCount} sub-categor${childCount === 1 ? 'y' : 'ies'}. Delete or move them first.`);
  }

  // With force, detach product_categories rows first, then delete the category.
  if (inUseCount > 0 && opts.force) {
    db.run(`DELETE FROM product_categories WHERE category_id = ?`, [id]);
  }
  db.run(`DELETE FROM categories WHERE id = ?`, [id]);
  return { id, deleted: true, detached_products: opts.force ? inUseCount : 0 };
}
