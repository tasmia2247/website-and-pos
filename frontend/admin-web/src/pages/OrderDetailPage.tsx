import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type AdminOrderDetail } from '../lib/api';
import { formatBDT, formatDate, statusBadge, paymentMethodLabel } from '../lib/format';
import { useToast } from '../state/ToastContext';
import { ChevronLeft, WhatsappIcon } from '../components/Icons';

const NEXT_STATUS: Record<string, string[]> = {
  PENDING_CONFIRMATION: ['CONFIRMED', 'ON_HOLD', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'ON_HOLD', 'CANCELLED'],
  PROCESSING: ['READY_TO_DISPATCH', 'ON_HOLD', 'CANCELLED'],
  READY_TO_DISPATCH: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['DELIVERED', 'RETURN_REQUESTED'],
  DELIVERED: ['RETURN_REQUESTED'],
  ON_HOLD: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { push } = useToast();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [busy, setBusy] = useState(false);

  // Manual payment confirmation state
  const [payAmount, setPayAmount] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');

  async function load() {
    if (!id) return;
    const d = await api.getOrder(id);
    setOrder(d);
    const outstanding = d.grand_total - (d.paid_total ?? 0);
    setPayAmount(outstanding > 0 ? (outstanding / 100).toString() : '');
  }
  useEffect(() => { void load(); }, [id]);

  async function changeStatus(to: string) {
    if (!order) return;
    setBusy(true);
    try {
      const updated = await api.updateOrderStatus(order.id, to);
      setOrder(updated);
      push(`Status → ${statusBadge(to).label}`, 'ok');
    } catch (e) {
      push((e as Error).message, 'err');
    } finally { setBusy(false); }
  }

  async function confirmPayment(status: 'PAID' | 'PARTIALLY_PAID' | 'FAILED') {
    if (!order) return;
    const amountMinor = Math.round(parseFloat(payAmount || '0') * 100);
    if (status !== 'FAILED' && amountMinor <= 0) {
      push('Enter the received amount', 'err'); return;
    }
    setBusy(true);
    try {
      const updated = await api.confirmPayment(order.id, {
        amount: status === 'FAILED' ? 0 : amountMinor,
        reference: payRef || undefined,
        note: payNote || undefined,
        status,
      });
      setOrder(updated);
      setPayAmount(''); setPayRef(''); setPayNote('');
      push(`Payment ${statusBadge(status).label.toLowerCase()}`, 'ok');
    } catch (e) {
      push((e as Error).message, 'err');
    } finally { setBusy(false); }
  }

  function openWhatsapp() {
    if (!order) return;
    const mobile = (order.customer_mobile_snapshot ?? '').replace(/\D/g, '');
    const msg = `Hello, regarding your order #${order.order_number} for ${formatBDT(order.grand_total)}.`;
    const url = `https://wa.me/${mobile}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  if (!order) return <div className="spinner" />;

  const ob = statusBadge(order.order_status);
  const pb = statusBadge(order.payment_status);
  const outstanding = order.grand_total - (order.paid_total ?? 0);
  const allowedNext = NEXT_STATUS[order.order_status] ?? [];
  const canConfirm = order.payment_status !== 'PAID' && order.payment_status !== 'REFUNDED';

  return (
    <>
      <div className="page-head">
        <div>
          <div style={{ marginBottom: 6 }}>
            <Link to="/orders" className="text-muted" style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ChevronLeft style={{ width: 14, height: 14 }} /> Orders
            </Link>
          </div>
          <h2 className="text-mono" style={{ fontSize: 22 }}>{order.order_number}</h2>
          <p>
            <span className={`badge ${ob.cls}`}>{ob.label}</span>{' '}
            <span className={`badge ${pb.cls}`}>{pb.label}</span>
            <span className="text-muted" style={{ marginLeft: 8 }}>
              · Placed {formatDate(order.created_at)}
            </span>
          </p>
        </div>
        <div className="flex gap-1">
          {order.customer_mobile_snapshot && (
            <button className="btn btn-ghost" onClick={openWhatsapp} title="Message on WhatsApp">
              <WhatsappIcon /> WhatsApp
            </button>
          )}
          {allowedNext.map((s) => (
            <button key={s} className="btn btn-sm" onClick={() => changeStatus(s)} disabled={busy}>
              → {statusBadge(s).label}
            </button>
          ))}
        </div>
      </div>

      <div className="detail-grid">
        {/* LEFT COLUMN */}
        <div>
          {/* Line items */}
          <div className="detail-section">
            <div className="detail-section-head"><h3>Items ({order.items.length})</h3></div>
            <div className="detail-section-body" style={{ padding: 0 }}>
              <table className="items">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th className="num">Qty</th>
                    <th className="num">Price</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it) => (
                    <tr key={it.id}>
                      <td>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          {it.image_url_snapshot && <img src={it.image_url_snapshot} alt="" />}
                          <div>
                            <div style={{ fontWeight: 500 }}>{it.product_name_snapshot}</div>
                            {it.variant_snapshot && <div className="text-muted" style={{ fontSize: 12 }}>{it.variant_snapshot}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="text-mono text-muted">{it.sku_snapshot}</td>
                      <td className="num">{it.quantity}</td>
                      <td className="num">{formatBDT(it.unit_price)}</td>
                      <td className="num">{formatBDT(it.line_total)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={4} className="num text-muted">Subtotal</td>
                    <td className="num">{formatBDT(order.subtotal)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="num text-muted">Delivery</td>
                    <td className="num">{formatBDT(order.delivery_charge)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="num" style={{ fontWeight: 600 }}>Grand total</td>
                    <td className="num" style={{ fontWeight: 600 }}>{formatBDT(order.grand_total)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="num text-muted">Paid</td>
                    <td className="num text-ok">{formatBDT(order.paid_total ?? 0)}</td>
                  </tr>
                  {outstanding > 0 && (
                    <tr>
                      <td colSpan={4} className="num" style={{ fontWeight: 600 }}>Outstanding</td>
                      <td className="num text-err" style={{ fontWeight: 600 }}>{formatBDT(outstanding)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Manual payment confirmation */}
          {canConfirm && (
            <div className="detail-section">
              <div className="detail-section-head">
                <h3>Manual Payment Confirmation</h3>
                <span className="badge warn">SRS §10.4</span>
              </div>
              <div className="detail-section-body">
                <p className="text-muted" style={{ fontSize: 13, marginTop: 0 }}>
                  Verify payment externally (bKash, Nagad, bank transfer, WhatsApp message) and record it here.
                  Clicking WhatsApp alone does <strong>not</strong> mark payment as received.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field">
                    <label>Amount received (৳)</label>
                    <input
                      type="number" step="0.01" min="0"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder="0.00"
                    />
                    <div className="hint">Outstanding: {formatBDT(outstanding)}</div>
                  </div>
                  <div className="field">
                    <label>External reference (optional)</label>
                    <input
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="bKash TrxID, bank ref…"
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Internal note</label>
                  <textarea rows={2} value={payNote} onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Who verified, when, how…" />
                </div>
                <div className="flex gap-1">
                  <button className="btn" disabled={busy} onClick={() => confirmPayment('PAID')}>
                    Mark Paid
                  </button>
                  <button className="btn btn-outline" disabled={busy} onClick={() => confirmPayment('PARTIALLY_PAID')}>
                    Record Partial
                  </button>
                  <button className="btn btn-danger" disabled={busy} onClick={() => confirmPayment('FAILED')}>
                    Mark Failed
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* History */}
          <div className="detail-section">
            <div className="detail-section-head"><h3>Status History</h3></div>
            <div className="detail-section-body">
              <ul className="timeline">
                {order.history.map((h) => (
                  <li key={h.id}>
                    <strong>{h.from_status ? `${h.from_status} → ${h.to_status}` : h.to_status}</strong>
                    {h.note && <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>{h.note}</div>}
                    <span className="meta">{formatDate(h.changed_at)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div>
          <div className="detail-section">
            <div className="detail-section-head"><h3>Customer</h3></div>
            <div className="detail-section-body">
              <div style={{ fontWeight: 500, fontSize: 15, marginBottom: 2 }}>{order.customer_name_snapshot}</div>
              <div className="text-mono text-muted" style={{ fontSize: 13 }}>{order.customer_mobile_snapshot}</div>
              {order.address && (
                <div style={{ fontSize: 13, color: 'var(--ink-soft)', marginTop: 12, lineHeight: 1.6 }}>
                  {order.address.address_line}<br />
                  {order.address.area && `${order.address.area}, `}{order.address.city}<br />
                  {order.address.district}{order.address.postal_code ? ' – ' + order.address.postal_code : ''}
                  {order.address.note && (
                    <div className="text-muted" style={{ fontSize: 12, fontStyle: 'italic', marginTop: 8 }}>
                      Note: {order.address.note}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="detail-section">
            <div className="detail-section-head"><h3>Payment</h3></div>
            <div className="detail-section-body">
              <dl className="kv"><dt>Method</dt><dd>{paymentMethodLabel(order.payment_method)}</dd></dl>
              <dl className="kv"><dt>Status</dt><dd><span className={`badge ${pb.cls}`}>{pb.label}</span></dd></dl>
              <dl className="kv"><dt>Grand total</dt><dd>{formatBDT(order.grand_total)}</dd></dl>
              <dl className="kv"><dt>Paid</dt><dd>{formatBDT(order.paid_total ?? 0)}</dd></dl>
              {outstanding > 0 && (
                <dl className="kv"><dt>Outstanding</dt><dd className="text-err">{formatBDT(outstanding)}</dd></dl>
              )}
              {order.payments.length > 0 && (
                <>
                  <div style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginTop: 16, marginBottom: 8, fontWeight: 600 }}>
                    Payment records
                  </div>
                  {order.payments.map((p) => (
                    <div key={p.id} style={{ fontSize: 12, padding: '8px 0', borderTop: '1px solid var(--line)' }}>
                      <div className="flex-between">
                        <span>{paymentMethodLabel(p.method)}</span>
                        <span className={`badge ${statusBadge(p.status).cls}`}>{statusBadge(p.status).label}</span>
                      </div>
                      <div className="text-muted" style={{ marginTop: 2 }}>
                        {formatBDT(p.amount_received)} / {formatBDT(p.amount_due)}
                      </div>
                      {p.external_reference && <div className="text-mono text-muted">ref: {p.external_reference}</div>}
                      {p.staff_note && <div className="text-muted" style={{ fontStyle: 'italic', marginTop: 4 }}>{p.staff_note}</div>}
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
