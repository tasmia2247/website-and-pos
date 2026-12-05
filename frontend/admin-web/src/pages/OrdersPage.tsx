import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type AdminOrder } from '../lib/api';
import { formatBDT, timeAgo, statusBadge, paymentMethodLabel } from '../lib/format';
import { SearchIcon, RefreshIcon } from '../components/Icons';

const STATUS_OPTIONS = [
  '', 'PENDING_CONFIRMATION', 'CONFIRMED', 'PROCESSING', 'READY_TO_DISPATCH',
  'DISPATCHED', 'DELIVERED', 'ON_HOLD', 'CANCELLED',
];

export default function OrdersPage() {
  const [items, setItems] = useState<AdminOrder[] | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setItems(null);
    api.listOrders({ q, status, limit: 50 }).then((d) => {
      setItems(d.items); setTotal(d.total);
    }).catch(() => setItems([]));
  }, [q, status, reload]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Orders</h2>
          <p>{total > 0 ? `${total} total orders` : 'All customer and POS orders'}</p>
        </div>
        <button className="btn btn-outline" onClick={() => setReload((n) => n + 1)}>
          <RefreshIcon /> Refresh
        </button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <div className="search">
            <SearchIcon />
            <input
              type="search"
              placeholder="Search order #, name, mobile…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s || 'all'} value={s}>{s ? statusBadge(s).label : 'All statuses'}</option>
            ))}
          </select>
          <div style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-muted)' }}>
            {items ? `${items.length} shown` : ''}
          </div>
        </div>

        {!items && <div className="spinner" />}
        {items && items.length === 0 && (
          <div className="empty"><h3>No orders match</h3><p>Try clearing filters.</p></div>
        )}

        {items && items.length > 0 && (
          <table className="data">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Mobile</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Pay Status</th>
                <th className="num">Total</th>
                <th>Placed</th>
              </tr>
            </thead>
            <tbody>
              {items.map((o) => {
                const ob = statusBadge(o.order_status);
                const pb = statusBadge(o.payment_status);
                return (
                  <tr key={o.id}>
                    <td><Link to={`/orders/${o.id}`} className="mono">{o.order_number}</Link></td>
                    <td>{o.customer_name_snapshot}</td>
                    <td className="text-mono text-muted">{o.customer_mobile_snapshot}</td>
                    <td><span className="badge muted">{paymentMethodLabel(o.payment_method)}</span></td>
                    <td><span className={`badge ${ob.cls}`}>{ob.label}</span></td>
                    <td><span className={`badge ${pb.cls}`}>{pb.label}</span></td>
                    <td className="num">{formatBDT(o.grand_total)}</td>
                    <td className="text-muted">{timeAgo(o.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
