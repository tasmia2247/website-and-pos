import { db } from '../../database/db.js';
import { nanoid } from 'nanoid';
import { HttpError } from '../../common/response.js';

interface CartRow { id: string; customer_id: string | null; session_key: string; created_at: number; }
interface VariantRow {
  id: string; sku: string; size_value: string | null; color_value: string | null;
  selling_price: number; compare_at_price: number | null; product_id: string;
  product_name_en: string; product_name_bn: string | null; product_slug: string;
  image_url: string | null; available_qty: number;
}

function ensureCart(sessionKey: string, customerId?: string): CartRow {
  let cart = db.get<CartRow>(`SELECT * FROM carts WHERE session_key = ?`, [sessionKey]);
  if (!cart) {
    const id = nanoid(12);
    db.run(
      `INSERT INTO carts (id, customer_id, session_key, created_at) VALUES (?,?,?,?)`,
      [id, customerId ?? null, sessionKey, Date.now()]
    );
    cart = db.get<CartRow>(`SELECT * FROM carts WHERE id = ?`, [id])!;
  }
  return cart;
}

export function getCart(sessionKey: string) {
  const cart = ensureCart(sessionKey);
  const items = db.all<{
    id: string; variant_id: string; quantity: number;
    sku: string; size_value: string | null; color_value: string | null;
    selling_price: number; compare_at_price: number | null;
    product_id: string; product_name_en: string; product_name_bn: string | null;
    product_slug: string; image_url: string | null; available_qty: number;
  }>(
    `SELECT ci.id, ci.variant_id, ci.quantity,
            v.sku, v.size_value, v.color_value, v.selling_price, v.compare_at_price,
            p.id AS product_id, p.name_en AS product_name_en, p.name_bn AS product_name_bn, p.slug AS product_slug,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC LIMIT 1) AS image_url,
            COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) - COALESCE(ib.damaged_qty,0) AS available_qty
     FROM cart_items ci
     JOIN product_variants v ON v.id = ci.variant_id
     JOIN products p ON p.id = v.product_id
     LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
     WHERE ci.cart_id = ?`,
    [cart.id]
  );
  const subtotal = items.reduce((s, it) => s + it.selling_price * it.quantity, 0);
  return { cart, items, subtotal };
}

export function addItem(sessionKey: string, variantId: string, quantity: number) {
  if (quantity < 1) throw new HttpError(422, 'Quantity must be at least 1');
  const variant = db.get<VariantRow>(
    `SELECT v.id, v.sku, v.size_value, v.color_value, v.selling_price, v.compare_at_price, v.product_id,
            p.name_en AS product_name_en, p.name_bn AS product_name_bn, p.slug AS product_slug,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC LIMIT 1) AS image_url,
            COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) - COALESCE(ib.damaged_qty,0) AS available_qty
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
     WHERE v.id = ? AND v.status='ACTIVE' AND p.status='ACTIVE'`,
    [variantId]
  );
  if (!variant) throw new HttpError(404, 'Variant not found or unavailable');

  const cart = ensureCart(sessionKey);
  const existing = db.get<{ id: string; quantity: number }>(
    `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?`,
    [cart.id, variantId]
  );
  const newQty = (existing?.quantity ?? 0) + quantity;
  if (newQty > variant.available_qty) {
    throw new HttpError(409, `Only ${variant.available_qty} in stock`);
  }
  if (existing) {
    db.run(`UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?`,
      [newQty, Date.now(), existing.id]);
  } else {
    db.run(
      `INSERT INTO cart_items (id, cart_id, variant_id, quantity) VALUES (?,?,?,?)`,
      [nanoid(12), cart.id, variantId, quantity]
    );
  }
  return getCart(sessionKey);
}

export function updateItem(sessionKey: string, itemId: string, quantity: number) {
  const cart = ensureCart(sessionKey);
  const item = db.get<{ id: string; variant_id: string }>(
    `SELECT id, variant_id FROM cart_items WHERE id = ? AND cart_id = ?`,
    [itemId, cart.id]
  );
  if (!item) throw new HttpError(404, 'Cart item not found');
  if (quantity <= 0) {
    db.run(`DELETE FROM cart_items WHERE id = ?`, [itemId]);
  } else {
    const avail = db.get<{ q: number }>(
      `SELECT COALESCE(on_hand_qty,0) - COALESCE(reserved_qty,0) - COALESCE(damaged_qty,0) AS q
       FROM inventory_balances WHERE variant_id = ?`,
      [item.variant_id]
    );
    if (avail && quantity > avail.q) throw new HttpError(409, `Only ${avail.q} in stock`);
    db.run(`UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?`,
      [quantity, Date.now(), itemId]);
  }
  return getCart(sessionKey);
}

export function removeItem(sessionKey: string, itemId: string) {
  const cart = ensureCart(sessionKey);
  db.run(`DELETE FROM cart_items WHERE id = ? AND cart_id = ?`, [itemId, cart.id]);
  return getCart(sessionKey);
}
