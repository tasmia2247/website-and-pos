import { useEffect, useState } from 'react';
import { api, type InventoryRow } from '../lib/api';
import { useToast } from '../state/ToastContext';
import { SearchIcon, PlusIcon, MinusIcon, AlertIcon, CloseIcon } from '../components/Icons';

type AdjustType = 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'DAMAGE_WRITE_OFF';

export default function InventoryPage() {
  const { push } = useToast();
  const [items, setItems] = useState<InventoryRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [reload, setReload] = useState(0);

  // Adjust modal state
  const [selected, setSelected] = useState<InventoryRow | null>(null);
  const [type, setType] = useState<AdjustType>('ADJUSTMENT_IN');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(null);
    api.listInventory({ q, limit: 80 }).then((d) => {
      setItems(d.items); setTotal(d.total);
    }).catch(() => setItems([]));
  }, [q, reload]);

  function openAdjust(row: InventoryRow, t: AdjustType) {
    setSelected(row); setType(t); setQty('1'); setReason('');
  }

  async function submitAdjust() {
    if (!selected) return;
    const n = parseInt(qty, 10);
    if (!n || n < 1) { push('Quantity must be at least 1', 'err'); return; }
    if (reason.trim().length < 3) { push('Reason is required (min 3 chars)', 'err'); return; }
    setBusy(true);
    try {
      await api.adjustInventory(selected.variant_id, { adjustment: n, reason: reason.trim(), type });
      push(`Stock ${type === 'ADJUSTMENT_IN' ? '+' : '−'}${n} · ${selected.sku}`, 'ok');
      setSelected(null);
      setReload((x) => x + 1);
    } catch (e) {
      push((e as Error).message, 'err');
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Inventory</h2>
          <p>{total > 0 ? `${total} active variants` : 'Per-variant stock levels with audit-trailed adjustments (SRS §12)'}</p>
        </div>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <div className="search">
            <SearchIcon />
            <input
              placeholder="Search SKU or product name…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-muted)' }}>
            Available = on-hand − reserved − damaged
          </div>
        </div>

        {!items && <div className="spinner" />}
        {items && items.length === 0 && <div className="empty"><h3>No variants</h3></div>}

        {items && items.length > 0 && (
          <table className="data">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product / Variant</th>
                <th className="num">On hand</th>
                <th className="num">Reserved</th>
                <th className="num">Damaged</th>
                <th className="num">Available</th>
                <th className="num">Reorder</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const low = row.available <= row.reorder_level;
                return (
                  <tr key={row.variant_id}>
                    <td className="text-mono">{row.sku}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{row.product_name}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {[row.size_value, row.color_value].filter(Boolean).join(' / ') || '—'}
                      </div>
                    </td>
                    <td className="num">{row.on_hand}</td>
                    <td className="num text-muted">{row.reserved}</td>
                    <td className="num text-muted">{row.damaged}</td>
                    <td className="num">
                      <span style={{ fontWeight: 600 }} className={low ? 'text-err' : row.available > 0 ? 'text-ok' : 'text-err'}>
                        {row.available}
                      </span>
                      {low && <AlertIcon style={{ width: 12, height: 12, color: 'var(--warn)', verticalAlign: 'middle', marginLeft: 4 }} />}
                    </td>
                    <td className="num text-muted">{row.reorder_level}</td>
                    <td>
                      <div className="flex gap-1">
                        <button className="btn btn-sm btn-ghost" onClick={() => openAdjust(row, 'ADJUSTMENT_IN')} title="Add stock">
                          <PlusIcon /> In
                        </button>
                        <button className="btn btn-sm btn-ghost" onClick={() => openAdjust(row, 'ADJUSTMENT_OUT')} title="Remove stock">
                          <MinusIcon /> Out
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

      {/* Adjust modal (drawer) */}
      <div className={`backdrop ${selected ? 'open' : ''}`} onClick={() => setSelected(null)} />
      <aside className={`drawer ${selected ? 'open' : ''}`}>
        <div className="drawer-head">
          <h3>Adjust Stock</h3>
          <button className="icon-btn" onClick={() => setSelected(null)}><CloseIcon /></button>
        </div>
        {selected && (
          <div className="drawer-body">
            <div className="text-muted" style={{ fontSize: 12, marginBottom: 4 }}>SKU</div>
            <div className="text-mono" style={{ marginBottom: 20 }}>{selected.sku}</div>
            <div style={{ fontWeight: 500 }}>{selected.product_name}</div>
            <div className="text-muted" style={{ fontSize: 13, marginBottom: 20 }}>
              {[selected.size_value, selected.color_value].filter(Boolean).join(' / ')}
            </div>
            <div className="field">
              <label>Adjustment type</label>
              <select value={type} onChange={(e) => setType(e.target.value as AdjustType)}>
                <option value="ADJUSTMENT_IN">Add stock (recount up / found)</option>
                <option value="ADJUSTMENT_OUT">Remove stock (recount down)</option>
                <option value="DAMAGE_WRITE_OFF">Damage write-off</option>
              </select>
              <div className="hint">
                Current on-hand: {selected.on_hand} · available: {selected.available}
              </div>
            </div>
            <div className="field">
              <label>Quantity</label>
              <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
            <div className="field">
              <label>Reason (required, auditable)</label>
              <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
                placeholder="E.g. Monthly physical count reconciliation, 2 pcs torn during steaming…" />
            </div>
          </div>
        )}
        <div className="drawer-foot">
          <button className="btn btn-ghost" onClick={() => setSelected(null)}>Cancel</button>
          <button className="btn" disabled={busy} onClick={submitAdjust}>
            {busy ? 'Saving…' : 'Post adjustment'}
          </button>
        </div>
      </aside>
    </>
  );
}
