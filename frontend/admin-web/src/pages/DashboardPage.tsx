import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type DashboardData } from '../lib/api';
import { formatBDT, timeAgo, statusBadge } from '../lib/format';
import { AlertIcon } from '../components/Icons';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.dashboard().then(setData).catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="card text-err">{err}</div>;
  if (!data) return <div className="spinner" />;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Dashboard</h2>
          <p>Business at a glance — refresh the page for the latest numbers.</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat ok">
          <div className="label">Gross Sales</div>
          <div className="value">{formatBDT(data.grossSales)}</div>
          <div className="sub">Across {data.totalOrders} orders</div>
        </div>
        <div className="stat info">
          <div className="label">Orders in Pipeline</div>
          <div className="value">{data.pendingOrders}</div>
          <div className="sub">Pending, confirmed, processing</div>
        </div>
        <div className="stat warn">
          <div className="label">Payment Follow-up</div>
          <div className="value">{data.awaitingPayment}</div>
          <div className="sub">COD unpaid + WhatsApp awaiting</div>
        </div>
        <div className="stat err">
          <div className="label">COD to Collect</div>
          <div className="value">{data.codPending}</div>
          <div className="sub">Cash on delivery pending</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, alignItems: 'start' }}>
        {/* Recent orders */}
        <div className="table-wrap">
          <div className="table-toolbar">
            <strong style={{ fontSize: 13 }}>Recent Orders</strong>
            <Link to="/orders" className="btn btn-sm btn-ghost" style={{ marginLeft: 'auto' }}>View all</Link>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Payment</th>
                <th className="num">Total</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((o) => {
                const ob = statusBadge(o.order_status);
                const pb = statusBadge(o.payment_status);
                return (
                  <tr key={o.id}>
                    <td><Link to={`/orders/${o.id}`} className="mono">{o.order_number}</Link></td>
                    <td>{o.customer_name_snapshot}</td>
                    <td><span className={`badge ${ob.cls}`}>{ob.label}</span></td>
                    <td><span className={`badge ${pb.cls}`}>{pb.label}</span></td>
                    <td className="num">{formatBDT(o.grand_total)}</td>
                    <td className="text-muted">{timeAgo(o.created_at)}</td>
                  </tr>
                );
              })}
              {data.recentOrders.length === 0 && (
                <tr><td colSpan={6} className="empty">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Low stock */}
        <div className="table-wrap">
          <div className="table-toolbar">
            <strong style={{ fontSize: 13 }}>
              <AlertIcon style={{ width: 14, height: 14, color: 'var(--warn)', verticalAlign: 'text-bottom', marginRight: 6 }} />
              Low Stock
            </strong>
            <Link to="/inventory" className="btn btn-sm btn-ghost" style={{ marginLeft: 'auto' }}>Inventory</Link>
          </div>
          <table className="data">
            <thead>
              <tr>
                <th>SKU / Variant</th>
                <th className="num">Avail.</th>
              </tr>
            </thead>
            <tbody>
              {data.lowStock.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{v.product_name}</div>
                    <div className="text-mono text-muted">
                      {v.sku} · {[v.size_value, v.color_value].filter(Boolean).join(' / ')}
                    </div>
                  </td>
                  <td className="num">
                    <span className={v.available <= 0 ? 'text-err' : 'text-muted'}>
                      {v.available} / {v.reorder_level}
                    </span>
                  </td>
                </tr>
              ))}
              {data.lowStock.length === 0 && (
                <tr><td colSpan={2} className="empty text-ok">All variants above reorder level.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
