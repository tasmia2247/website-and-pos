import { db } from '../../database/db.js';
import { nanoid } from 'nanoid';
import { HttpError } from '../../common/response.js';

type Row = Record<string, unknown>;

// ===== DASHBOARD =====
export function dashboard() {
  const totalOrders = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders`)?.c ?? 0;
  const pendingOrders = db.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM orders WHERE order_status IN ('PENDING_CONFIRMATION','CONFIRMED','PROCESSING')`
  )?.c ?? 0;
  const awaitingPayment = db.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM orders WHERE payment_status IN ('AWAITING_MANUAL_CONFIRMATION','PENDING') AND order_status NOT IN ('CANCELLED')`
  )?.c ?? 0;
  const codPending = db.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM orders WHERE payment_method='COD' AND payment_status='PENDING'`
  )?.c ?? 0;

  const totals = db.get<{ gross: number; net: number }>(
    `SELECT COALESCE(SUM(grand_total),0) AS gross, COALESCE(SUM(subtotal),0) AS net FROM orders WHERE order_status NOT IN ('CANCELLED')`
  );

  const lowStock = db.all<Row>(
    `SELECT v.id, v.sku, v.size_value, v.color_value, p.name_en AS product_name, p.slug,
            COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) AS available, v.reorder_level
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
     WHERE v.status='ACTIVE' AND (COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0)) <= v.reorder_level
     ORDER BY available ASC
     LIMIT 10`
  );

  const recentOrders = db.all<Row>(
    `SELECT id, order_number, customer_name_snapshot, grand_total, order_status, payment_status, payment_method, created_at
     FROM orders ORDER BY created_at DESC LIMIT 8`
  );

  return {
    totalOrders, pendingOrders, awaitingPayment, codPending,
    grossSales: totals?.gross ?? 0, netSales: totals?.net ?? 0,
    lowStock, recentOrders,
  };
}

// ===== ORDERS =====
export function listOrders(opts: { status?: string; q?: string; limit?: number; offset?: number }) {
  const { status, q, limit = 20, offset = 0 } = opts;
  const where: string[] = ['1=1'];
  const params: (string | number)[] = [];
  if (status) { where.push(`order_status = ?`); params.push(status); }
  if (q) {
    where.push(`(order_number LIKE ? OR customer_name_snapshot LIKE ? OR customer_mobile_snapshot LIKE ?)`);
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const items = db.all<Row>(
    `SELECT id, order_number, customer_name_snapshot, customer_mobile_snapshot, grand_total, paid_total,
            order_status, payment_status, payment_method, channel, created_at
     FROM orders WHERE ${where.join(' AND ')}
     ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const total = db.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM orders WHERE ${where.join(' AND ')}`,
    params
  )?.c ?? 0;
  return { items, total, limit, offset };
}

export function getOrderDetail(id: string) {
  const order = db.get<Row>(`SELECT * FROM orders WHERE id = ? OR order_number = ?`, [id, id]);
  if (!order) throw new HttpError(404, 'Order not found');
  const items = db.all<Row>(`SELECT * FROM order_items WHERE order_id = ?`, [order.id as string]);
  const payments = db.all<Row>(`SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC`, [order.id as string]);
  const history = db.all<Row>(
    `SELECT * FROM order_status_history WHERE order_id = ? ORDER BY changed_at DESC`,
    [order.id as string]
  );
  const address = order.address_snapshot_json ? JSON.parse(order.address_snapshot_json as string) : null;
  return { ...order, address, items, payments, history };
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING_CONFIRMATION: ['CONFIRMED', 'ON_HOLD', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'ON_HOLD', 'CANCELLED'],
  PROCESSING: ['READY_TO_DISPATCH', 'ON_HOLD', 'CANCELLED'],
  READY_TO_DISPATCH: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['DELIVERED', 'RETURN_REQUESTED'],
  DELIVERED: ['RETURN_REQUESTED'],
  ON_HOLD: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
};

export function updateOrderStatus(id: string, toStatus: string, note: string | undefined, actorId: string) {
  const order = db.get<{ id: string; order_status: string }>(
    `SELECT id, order_status FROM orders WHERE id = ? OR order_number = ?`, [id, id]
  );
  if (!order) throw new HttpError(404, 'Order not found');
  const allowed = ALLOWED_TRANSITIONS[order.order_status] ?? [];
  if (!allowed.includes(toStatus)) {
    throw new HttpError(422, `Cannot transition from ${order.order_status} to ${toStatus}`);
  }
  return db.transaction(() => {
    db.run(`UPDATE orders SET order_status = ?, updated_at = ? WHERE id = ?`,
      [toStatus, Date.now(), order.id]);
    db.run(
      `INSERT INTO order_status_history (id, order_id, from_status, to_status, note, changed_by, changed_at) VALUES (?,?,?,?,?,?,?)`,
      [nanoid(12), order.id, order.order_status, toStatus, note ?? null, actorId, Date.now()]
    );

    // On CANCELLED, release reservations
    if (toStatus === 'CANCELLED') {
      const reservations = db.all<{ id: string; variant_id: string; warehouse_id: string; quantity: number }>(
        `SELECT id, variant_id, warehouse_id, quantity FROM stock_reservations WHERE order_id = ? AND status='ACTIVE'`,
        [order.id]
      );
      for (const r of reservations) {
        db.run(`UPDATE stock_reservations SET status='RELEASED', released_at = ? WHERE id = ?`,
          [Date.now(), r.id]);
        db.run(`UPDATE inventory_balances SET reserved_qty = MAX(0, reserved_qty - ?) WHERE variant_id = ? AND warehouse_id = ?`,
          [r.quantity, r.variant_id, r.warehouse_id]);
        db.run(
          `INSERT INTO stock_movements (id, warehouse_id, variant_id, movement_type, quantity, reference_type, reference_id, reason)
           VALUES (?,?,?,?,?,?,?,?)`,
          [nanoid(12), r.warehouse_id, r.variant_id, 'RESERVATION_RELEASE', r.quantity, 'ORDER', order.id, 'Order cancelled']
        );
      }
    }

    // On DISPATCHED, consume reservation into fulfilment (deduct on-hand)
    if (toStatus === 'DISPATCHED') {
      const reservations = db.all<{ id: string; variant_id: string; warehouse_id: string; quantity: number }>(
        `SELECT id, variant_id, warehouse_id, quantity FROM stock_reservations WHERE order_id = ? AND status='ACTIVE'`,
        [order.id]
      );
      for (const r of reservations) {
        db.run(`UPDATE stock_reservations SET status='CONSUMED' WHERE id = ?`, [r.id]);
        db.run(`UPDATE inventory_balances SET on_hand_qty = MAX(0, on_hand_qty - ?), reserved_qty = MAX(0, reserved_qty - ?) WHERE variant_id = ? AND warehouse_id = ?`,
          [r.quantity, r.quantity, r.variant_id, r.warehouse_id]);
        db.run(
          `INSERT INTO stock_movements (id, warehouse_id, variant_id, movement_type, quantity, reference_type, reference_id)
           VALUES (?,?,?,?,?,?,?)`,
          [nanoid(12), r.warehouse_id, r.variant_id, 'ONLINE_FULFILMENT', r.quantity, 'ORDER', order.id]
        );
      }
    }

    return getOrderDetail(order.id);
  });
}

// ===== PAYMENT CONFIRMATION (SRS §10.4) =====
export function confirmPayment(
  orderId: string,
  input: { amount: number; reference?: string; note?: string; status: 'PAID' | 'PARTIALLY_PAID' | 'FAILED' },
  actorId: string
) {
  const order = db.get<{ id: string; grand_total: number; paid_total: number }>(
    `SELECT id, grand_total, paid_total FROM orders WHERE id = ? OR order_number = ?`, [orderId, orderId]
  );
  if (!order) throw new HttpError(404, 'Order not found');
  const payment = db.get<{ id: string; status: string; amount_due: number; amount_received: number }>(
    `SELECT id, status, amount_due, amount_received FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1`,
    [order.id]
  );
  if (!payment) throw new HttpError(404, 'No payment record found');
  if (input.amount < 0) throw new HttpError(422, 'Amount cannot be negative');

  return db.transaction(() => {
    const newReceived = payment.amount_received + input.amount;
    if (newReceived > order.grand_total) {
      throw new HttpError(422, 'Confirmed amount exceeds order total');
    }

    const nextStatus = input.status === 'FAILED'
      ? 'FAILED'
      : (newReceived >= order.grand_total ? 'PAID' : 'PARTIALLY_PAID');

    db.run(
      `UPDATE payments SET status = ?, amount_received = ?, external_reference = ?, confirmed_by = ?, confirmed_at = ?, staff_note = ? WHERE id = ?`,
      [nextStatus, newReceived, input.reference ?? null, actorId, Date.now(), input.note ?? null, payment.id]
    );
    db.run(
      `UPDATE orders SET payment_status = ?, paid_total = ?, updated_at = ? WHERE id = ?`,
      [nextStatus, newReceived, Date.now(), order.id]
    );
    db.run(
      `INSERT INTO order_status_history (id, order_id, from_status, to_status, note, changed_by) VALUES (?,?,?,?,?,?)`,
      [nanoid(12), order.id, payment.status, `payment:${nextStatus}`, `Manual confirmation: ${input.amount / 100} received`, actorId]
    );
    return getOrderDetail(order.id);
  });
}

// ===== PRODUCTS =====
export function listAdminProducts(opts: { q?: string; status?: string; limit?: number; offset?: number }) {
  const { q, status, limit = 20, offset = 0 } = opts;
  const where: string[] = ['1=1'];
  const params: (string | number)[] = [];
  if (q) {
    where.push(`(p.name_en LIKE ? OR p.product_code LIKE ? OR p.slug LIKE ?)`);
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (status) { where.push(`p.status = ?`); params.push(status); }

  const items = db.all<Row>(
    `SELECT p.id, p.slug, p.product_code, p.name_en, p.name_bn, p.status, p.updated_at,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC LIMIT 1) AS image_url,
            (SELECT COUNT(*) FROM product_variants v WHERE v.product_id = p.id) AS variant_count,
            (SELECT MIN(selling_price) FROM product_variants v WHERE v.product_id = p.id) AS min_price,
            (SELECT COALESCE(SUM(on_hand_qty),0) FROM inventory_balances ib
               JOIN product_variants v ON v.id = ib.variant_id WHERE v.product_id = p.id) AS total_stock
     FROM products p WHERE ${where.join(' AND ')}
     ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const total = db.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM products p WHERE ${where.join(' AND ')}`, params
  )?.c ?? 0;
  return { items, total };
}

export function updateProductStatus(id: string, status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED') {
  const existing = db.get(`SELECT id FROM products WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, 'Product not found');
  db.run(`UPDATE products SET status = ?, updated_at = ? WHERE id = ?`, [status, Date.now(), id]);
  return { id, status };
}

export function updateVariantPrice(variantId: string, sellingPrice: number, comparePrice?: number | null) {
  if (sellingPrice < 0) throw new HttpError(422, 'Price cannot be negative');
  db.run(
    `UPDATE product_variants SET selling_price = ?, compare_at_price = ? WHERE id = ?`,
    [sellingPrice, comparePrice ?? null, variantId]
  );
  return { id: variantId, selling_price: sellingPrice, compare_at_price: comparePrice ?? null };
}

// ===== INVENTORY =====
export function listInventory(opts: { q?: string; limit?: number; offset?: number }) {
  const { q, limit = 30, offset = 0 } = opts;
  const where: string[] = ['1=1'];
  const params: (string | number)[] = [];
  if (q) {
    where.push(`(v.sku LIKE ? OR p.name_en LIKE ?)`);
    params.push(`%${q}%`, `%${q}%`);
  }
  const items = db.all<Row>(
    `SELECT v.id AS variant_id, v.sku, v.size_value, v.color_value, v.reorder_level,
            p.id AS product_id, p.name_en AS product_name, p.slug,
            COALESCE(ib.on_hand_qty,0) AS on_hand,
            COALESCE(ib.reserved_qty,0) AS reserved,
            COALESCE(ib.damaged_qty,0) AS damaged,
            COALESCE(ib.on_hand_qty,0) - COALESCE(ib.reserved_qty,0) - COALESCE(ib.damaged_qty,0) AS available,
            ib.id AS balance_id, ib.warehouse_id
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     LEFT JOIN inventory_balances ib ON ib.variant_id = v.id
     WHERE ${where.join(' AND ')} AND v.status='ACTIVE'
     ORDER BY available ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const total = db.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE ${where.join(' AND ')} AND v.status='ACTIVE'`, params
  )?.c ?? 0;
  return { items, total };
}

export function adjustInventory(
  variantId: string,
  input: { adjustment: number; reason: string; type: 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'DAMAGE_WRITE_OFF' },
  actorId: string
) {
  if (!input.reason || input.reason.trim().length < 3) {
    throw new HttpError(422, 'Reason is required (min 3 characters)');
  }
  const bal = db.get<{ id: string; warehouse_id: string; on_hand_qty: number; damaged_qty: number }>(
    `SELECT id, warehouse_id, on_hand_qty, damaged_qty FROM inventory_balances WHERE variant_id = ?`,
    [variantId]
  );
  if (!bal) throw new HttpError(404, 'No inventory balance for this variant');

  return db.transaction(() => {
    if (input.type === 'ADJUSTMENT_IN') {
      db.run(`UPDATE inventory_balances SET on_hand_qty = on_hand_qty + ?, updated_at = ? WHERE id = ?`,
        [input.adjustment, Date.now(), bal.id]);
    } else if (input.type === 'ADJUSTMENT_OUT') {
      if (bal.on_hand_qty < input.adjustment) throw new HttpError(422, 'Insufficient on-hand stock');
      db.run(`UPDATE inventory_balances SET on_hand_qty = on_hand_qty - ?, updated_at = ? WHERE id = ?`,
        [input.adjustment, Date.now(), bal.id]);
    } else {
      if (bal.on_hand_qty < input.adjustment) throw new HttpError(422, 'Insufficient on-hand stock');
      db.run(`UPDATE inventory_balances SET on_hand_qty = on_hand_qty - ?, damaged_qty = damaged_qty + ?, updated_at = ? WHERE id = ?`,
        [input.adjustment, input.adjustment, Date.now(), bal.id]);
    }
    db.run(
      `INSERT INTO stock_movements (id, warehouse_id, variant_id, movement_type, quantity, reason, created_by)
       VALUES (?,?,?,?,?,?,?)`,
      [nanoid(12), bal.warehouse_id, variantId, input.type, input.adjustment, input.reason, actorId]
    );
    return { success: true };
  });
}

// ===== CATEGORIES =====
export function listAdminCategories() {
  return db.all<Row>(
    `SELECT id, slug, name_en, name_bn, image_key, sort_order, status FROM categories ORDER BY sort_order ASC, name_en ASC`
  );
}
