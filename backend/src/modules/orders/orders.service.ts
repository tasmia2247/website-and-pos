import { db } from '../../database/db.js';
import { nanoid } from 'nanoid';
import { HttpError } from '../../common/response.js';

type PaymentMethod = 'COD' | 'WHATSAPP_MANUAL';

export interface PlaceOrderInput {
  sessionKey: string;
  customerId?: string;
  customerName: string;
  customerMobile: string;
  address: {
    address_line: string; area?: string; city?: string;
    district: string; postal_code?: string; note?: string;
  };
  paymentMethod: PaymentMethod;
}

function orderNumber(): string {
  const d = new Date();
  const y = d.getFullYear();
  const seq = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders`)?.c ?? 0;
  return `ORD-${y}-${String(seq + 1).padStart(6, '0')}`;
}

function warehouseId(): string {
  const w = db.get<{ id: string }>(`SELECT id FROM warehouses WHERE status='ACTIVE' LIMIT 1`);
  if (!w) throw new HttpError(500, 'No active warehouse configured');
  return w.id;
}

export function placeOrder(input: PlaceOrderInput) {
  return db.transaction(() => {
    const cart = db.get<{ id: string }>(
      `SELECT id FROM carts WHERE session_key = ?`, [input.sessionKey]
    );
    if (!cart) throw new HttpError(404, 'Cart not found');

    const items = db.all<{
      id: string; variant_id: string; quantity: number; selling_price: number;
      cost_price: number; sku: string; size_value: string | null; color_value: string | null;
      product_id: string; product_name_en: string; image_url: string | null;
      available_qty: number;
    }>(
      `SELECT ci.id, ci.variant_id, ci.quantity, v.selling_price, v.cost_price,
              v.sku, v.size_value, v.color_value, v.product_id,
              p.name_en AS product_name_en,
              (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC LIMIT 1) AS image_url,
              COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) - COALESCE(ib.damaged_qty,0) AS available_qty
       FROM cart_items ci
       JOIN product_variants v ON v.id = ci.variant_id
       JOIN products p ON p.id = v.product_id
       LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
       WHERE ci.cart_id = ?`,
      [cart.id]
    );
    if (items.length === 0) throw new HttpError(422, 'Cart is empty');

    for (const it of items) {
      if (it.quantity > it.available_qty) {
        throw new HttpError(409, `Insufficient stock for ${it.product_name_en} (${it.sku})`);
      }
    }

    // Delivery charge: flat inside Dhaka for demo. Server-side authoritative.
    const settings = db.get<{ v: string }>(
      `SELECT setting_value_json AS v FROM site_settings WHERE setting_key='delivery'`
    );
    const delivery = settings ? JSON.parse(settings.v) : { flat_inside_dhaka: 7000, flat_outside_dhaka: 13000 };
    const insideDhaka = input.address.district.toLowerCase().includes('dhaka');
    const deliveryCharge = insideDhaka ? delivery.flat_inside_dhaka : delivery.flat_outside_dhaka;

    const subtotal = items.reduce((s, it) => s + it.selling_price * it.quantity, 0);
    const grandTotal = subtotal + deliveryCharge;

    const orderId = nanoid(12);
    const num = orderNumber();
    const wh = warehouseId();
    const now = Date.now();

    db.run(
      `INSERT INTO orders (id, order_number, customer_id, channel, order_status, payment_status, payment_method,
         customer_name_snapshot, customer_mobile_snapshot, address_snapshot_json,
         subtotal, discount_total, delivery_charge, grand_total, paid_total, currency, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        orderId, num, input.customerId ?? null, 'ONLINE',
        'PENDING_CONFIRMATION',
        input.paymentMethod === 'COD' ? 'PENDING' : 'AWAITING_MANUAL_CONFIRMATION',
        input.paymentMethod,
        input.customerName, input.customerMobile, JSON.stringify(input.address),
        subtotal, 0, deliveryCharge, grandTotal, 0, 'BDT', now, now,
      ]
    );

    for (const it of items) {
      db.run(
        `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name_snapshot, sku_snapshot,
          variant_snapshot, image_url_snapshot, quantity, unit_price, discount_amount, unit_cost_snapshot, line_total)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          nanoid(12), orderId, it.product_id, it.variant_id, it.product_name_en, it.sku,
          `${it.size_value ?? ''} / ${it.color_value ?? ''}`.trim(), it.image_url,
          it.quantity, it.selling_price, 0, it.cost_price, it.selling_price * it.quantity,
        ]
      );

      // Reserve stock
      db.run(
        `UPDATE inventory_balances SET reserved_qty = reserved_qty + ? WHERE variant_id = ? AND warehouse_id = ?`,
        [it.quantity, it.variant_id, wh]
      );
      db.run(
        `INSERT INTO stock_reservations (id, order_id, variant_id, warehouse_id, quantity, status, expires_at)
         VALUES (?,?,?,?,?,?,?)`,
        [nanoid(12), orderId, it.variant_id, wh, it.quantity, 'ACTIVE', now + 30 * 60 * 1000]
      );
      db.run(
        `INSERT INTO stock_movements (id, warehouse_id, variant_id, movement_type, quantity, reference_type, reference_id)
         VALUES (?,?,?,?,?,?,?)`,
        [nanoid(12), wh, it.variant_id, 'ONLINE_RESERVATION', it.quantity, 'ORDER', orderId]
      );
    }

    db.run(
      `INSERT INTO payments (id, order_id, method, status, amount_due, amount_received) VALUES (?,?,?,?,?,?)`,
      [
        nanoid(12), orderId, input.paymentMethod,
        input.paymentMethod === 'COD' ? 'PENDING' : 'AWAITING_MANUAL_CONFIRMATION',
        grandTotal, 0,
      ]
    );

    db.run(
      `INSERT INTO order_status_history (id, order_id, from_status, to_status, note) VALUES (?,?,?,?,?)`,
      [nanoid(12), orderId, null, 'PENDING_CONFIRMATION', 'Order placed']
    );

    // Clear cart
    db.run(`DELETE FROM cart_items WHERE cart_id = ?`, [cart.id]);

    return { orderId, orderNumber: num, grandTotal, subtotal, deliveryCharge, paymentMethod: input.paymentMethod };
  });
}

export function getOrder(orderNumber: string) {
  const order = db.get<Record<string, unknown>>(
    `SELECT * FROM orders WHERE order_number = ?`, [orderNumber]
  );
  if (!order) return null;
  const items = db.all<Record<string, unknown>>(
    `SELECT * FROM order_items WHERE order_id = ?`, [order.id as string]
  );
  return { ...order, items };
}
