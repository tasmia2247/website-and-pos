import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type AdminProduct } from '../lib/api';
import { formatBDT, statusBadge, timeAgo } from '../lib/format';
import { useToast } from '../state/ToastContext';
import { SearchIcon, PlusIcon } from '../components/Icons';

export default function ProductsPage() {
  const { push } = useToast();
  const nav = useNavigate();
  const [items, setItems] = useState<AdminProduct[] | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setItems(null);
    api.listProducts({ q, status, limit: 50 }).then((d) => {
      setItems(d.items); setTotal(d.total);
    }).catch(() => setItems([]));
  }, [q, status, reload]);

  async function toggleStatus(p: AdminProduct) {
    const next: 'ACTIVE' | 'DRAFT' = p.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE';
    try {
      await api.updateProductStatus(p.id, next);
      push(`${p.name_en} → ${next}`, 'ok');
      setReload((n) => n + 1);
    } catch (e) {
      push((e as Error).message, 'err');
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Products</h2>
          <p>{total > 0 ? `${total} products in catalogue` : 'Manage styles, variants and pricing'}</p>
        </div>
        <Link to="/products/new" className="btn">
          <PlusIcon /> New product
        </Link>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <div className="search">
            <SearchIcon />
            <input
              placeholder="Search name, SKU, code…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        {!items && <div className="spinner" />}
        {items && items.length === 0 && <div className="empty"><h3>No products</h3></div>}

        {items && items.length > 0 && (
          <table className="data">
            <thead>
              <tr>
                <th></th>
                <th>Product</th>
                <th>Code</th>
                <th>Variants</th>
                <th className="num">From</th>
                <th className="num">Stock</th>
                <th>Status</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => {
                const sb = statusBadge(p.status);
                return (
                  <tr key={p.id} className="row-link" onClick={(e) => {
                    if ((e.target as HTMLElement).closest('button')) return;
                    nav(`/products/${p.id}`);
                  }}>
                    <td>{p.image_url ? <img src={p.image_url} className="thumb" alt="" /> : <div className="thumb" />}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.name_en}</div>
                      {p.name_bn && <div className="text-muted" style={{ fontSize: 12 }}>{p.name_bn}</div>}
                    </td>
                    <td className="text-mono text-muted">{p.product_code}</td>
                    <td>{p.variant_count}</td>
                    <td className="num">{p.min_price != null ? formatBDT(p.min_price) : '—'}</td>
                    <td className="num">
                      <span className={p.total_stock <= 0 ? 'text-err' : ''}>{p.total_stock}</span>
                    </td>
                    <td><span className={`badge ${sb.cls}`}>{sb.label}</span></td>
                    <td className="text-muted">{timeAgo(p.updated_at)}</td>
                    <td>
                      <div className="flex gap-1">
                        <Link to={`/products/${p.id}`} className="btn btn-sm btn-ghost">Edit</Link>
                        <button className="btn btn-sm btn-ghost" onClick={(e) => { e.stopPropagation(); void toggleStatus(p); }}>
                          {p.status === 'ACTIVE' ? 'Unpublish' : 'Publish'}
                        </button>
                      </div>
                    </td>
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
