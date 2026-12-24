import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type AdminCategory, type AdminVariant, type ProductDetail, type ProductInput, type VariantInput } from '../lib/api';
import { formatBDT, formatDate, statusBadge } from '../lib/format';
import { useToast } from '../state/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { ChevronLeft, PlusIcon, CloseIcon, CheckIcon } from '../components/Icons';
import ImageUpload, { resolveImageUrl } from '../components/ImageUpload';

type Mode = 'create' | 'edit';

export default function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { push } = useToast();
  const mode: Mode = id === 'new' ? 'create' : 'edit';

  const [loading, setLoading] = useState(mode === 'edit');
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const [confirm, setConfirm] = useState<{ open: boolean; onYes: () => void; title: string; msg: string; danger?: boolean }>({
    open: false, onYes: () => undefined, title: '', msg: '',
  });

  // Product form state
  const [form, setForm] = useState<ProductInput>({
    name_en: '', name_bn: '', description_en: '', description_bn: '',
    brand: 'Aranya', status: 'DRAFT', category_ids: [],
  });

  async function reload() {
    if (!id || id === 'new') return;
    setLoading(true);
    try {
      const d = await api.getProductDetail(id);
      setDetail(d);
      setForm({
        name_en: d.name_en,
        name_bn: d.name_bn ?? '',
        description_en: d.description_en ?? '',
        description_bn: d.description_bn ?? '',
        slug: d.slug,
        brand: d.brand ?? '',
        product_code: d.product_code,
        status: d.status,
        seo_title: d.seo_title ?? '',
        seo_description: d.seo_description ?? '',
        category_ids: d.categories.map((c) => c.id),
      });
    } catch (e) {
      push((e as Error).message, 'err');
      nav('/products');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void reload(); }, [id]);
  useEffect(() => {
    api.listInventory({ limit: 0 }).catch(() => undefined); // warm; not needed here
    fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000/api/v1'}/admin/categories`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
    }).then(r => r.json()).then(b => setCats(b.data ?? []));
  }, []);

  function update<K extends keyof ProductInput>(k: K, v: ProductInput[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function toggleCategory(cid: string) {
    setForm((f) => {
      const current = f.category_ids ?? [];
      return { ...f, category_ids: current.includes(cid) ? current.filter(x => x !== cid) : [...current, cid] };
    });
  }

  async function saveProduct() {
    setBusy(true);
    try {
      if (mode === 'create') {
        const created = await api.createProduct(form);
        push('Product created', 'ok');
        nav(`/products/${created.id}`, { replace: true });
      } else if (detail) {
        await api.updateProduct(detail.id, form);
        push('Product saved', 'ok');
        await reload();
      }
    } catch (e) {
      push((e as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  }

  function askDelete() {
    if (!detail) return;
    setConfirm({
      open: true,
      title: `Delete "${detail.name_en}"?`,
      msg: 'This permanently removes the product and all its variants and images. Products with order history must be archived instead.',
      danger: true,
      onYes: async () => {
        setConfirm((c) => ({ ...c, open: false }));
        try {
          await api.deleteProduct(detail.id);
          push('Product deleted', 'ok');
          nav('/products');
        } catch (e) {
          push((e as Error).message, 'err');
        }
      },
    });
  }

  async function doArchive() {
    if (!detail) return;
    try {
      await api.archiveProduct(detail.id);
      push('Product archived', 'ok');
      await reload();
    } catch (e) { push((e as Error).message, 'err'); }
  }

  if (loading) return <div className="spinner" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div style={{ marginBottom: 6 }}>
            <Link to="/products" className="text-muted" style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ChevronLeft style={{ width: 14, height: 14 }} /> Products
            </Link>
          </div>
          <h2>{mode === 'create' ? 'New Product' : detail?.name_en}</h2>
          {detail && (
            <p>
              <span className="text-mono text-muted">{detail.product_code}</span>
              {' · '}
              <span className={`badge ${statusBadge(detail.status).cls}`}>{statusBadge(detail.status).label}</span>
              <span className="text-muted" style={{ marginLeft: 8 }}>
                Updated {formatDate(detail.updated_at)}
              </span>
            </p>
          )}
        </div>
        <div className="flex gap-1">
          {detail && detail.status !== 'ARCHIVED' && (
            <button className="btn btn-outline" onClick={doArchive} disabled={busy}>Archive</button>
          )}
          {detail && (
            <button className="btn btn-danger" onClick={askDelete} disabled={busy}>Delete</button>
          )}
          <button className="btn" onClick={saveProduct} disabled={busy}>
            {busy ? 'Saving…' : mode === 'create' ? 'Create product' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div>
          {/* General */}
          <div className="detail-section">
            <div className="detail-section-head"><h3>General</h3></div>
            <div className="detail-section-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label>Name (English) *</label>
                  <input value={form.name_en} onChange={(e) => update('name_en', e.target.value)} required />
                </div>
                <div className="field">
                  <label>Name (Bangla)</label>
                  <input value={form.name_bn ?? ''} onChange={(e) => update('name_bn', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label>Brand</label>
                  <input value={form.brand ?? ''} onChange={(e) => update('brand', e.target.value)} />
                </div>
                <div className="field">
                  <label>Product code</label>
                  <input value={form.product_code ?? ''} onChange={(e) => update('product_code', e.target.value)} />
                </div>
                <div className="field">
                  <label>Status</label>
                  <select value={form.status} onChange={(e) => update('status', e.target.value as ProductInput['status'])}>
                    <option value="DRAFT">Draft</option>
                    <option value="ACTIVE">Active</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>URL slug</label>
                <input
                  value={form.slug ?? ''}
                  onChange={(e) => update('slug', e.target.value)}
                  placeholder="auto-generated from name"
                />
                <div className="hint">Public URL: /product/<span className="text-mono">{form.slug || '…'}</span></div>
              </div>
              <div className="field">
                <label>Description (English)</label>
                <textarea rows={4} value={form.description_en ?? ''} onChange={(e) => update('description_en', e.target.value)} />
              </div>
              <div className="field">
                <label>Description (Bangla)</label>
                <textarea rows={4} value={form.description_bn ?? ''} onChange={(e) => update('description_bn', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Variants (edit mode only) */}
          {detail && (
            <VariantsSection detail={detail} onChanged={reload} />
          )}

          {/* Images (edit mode only) */}
          {detail && (
            <ImagesSection detail={detail} onChanged={reload} />
          )}
        </div>

        <div>
          {/* Categories */}
          <div className="detail-section">
            <div className="detail-section-head"><h3>Categories</h3></div>
            <div className="detail-section-body">
              {cats.length === 0 && <div className="text-muted" style={{ fontSize: 13 }}>No categories yet.</div>}
              {cats.map((c) => (
                <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.category_ids?.includes(c.id) ?? false}
                    onChange={() => toggleCategory(c.id)}
                  />
                  <span>{c.name_en}</span>
                  <span className="text-mono text-muted" style={{ marginLeft: 'auto', fontSize: 11 }}>/{c.slug}</span>
                </label>
              ))}
            </div>
          </div>

          {/* SEO */}
          <div className="detail-section">
            <div className="detail-section-head"><h3>SEO</h3></div>
            <div className="detail-section-body">
              <div className="field">
                <label>SEO title</label>
                <input value={form.seo_title ?? ''} onChange={(e) => update('seo_title', e.target.value)} />
              </div>
              <div className="field">
                <label>SEO description</label>
                <textarea rows={3} value={form.seo_description ?? ''} onChange={(e) => update('seo_description', e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.msg}
        confirmLabel="Delete"
        danger={confirm.danger}
        onConfirm={confirm.onYes}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
      />
    </>
  );
}

// ================== Variants Sub-section ==================
function VariantsSection({ detail, onChanged }: { detail: ProductDetail; onChanged: () => Promise<void> | void }) {
  const { push } = useToast();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<VariantInput>({
    sku: '', size_value: '', color_value: '', cost_price: 0,
    selling_price: 0, compare_at_price: null, reorder_level: 5, initial_stock: 0,
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<VariantInput>>({});
  const [confirm, setConfirm] = useState<{ open: boolean; onYes: () => void; title: string; msg: string }>({
    open: false, onYes: () => undefined, title: '', msg: '',
  });

  function toMinor(v: string | number): number {
    const n = typeof v === 'string' ? parseFloat(v || '0') : v;
    return Math.round(n * 100);
  }
  function toMajor(minor: number): string {
    return (minor / 100).toString();
  }

  async function addVariant() {
    const sellingMinor = toMinor(draft.selling_price as unknown as string);
    try {
      await api.createVariant(detail.id, {
        ...draft,
        sku: draft.sku?.trim() || undefined,
        cost_price: toMinor((draft.cost_price ?? 0) as unknown as string),
        selling_price: sellingMinor,
        compare_at_price: draft.compare_at_price != null ? toMinor(draft.compare_at_price as unknown as string) : null,
      });
      push('Variant added', 'ok');
      setAdding(false);
      setDraft({ sku: '', size_value: '', color_value: '', cost_price: 0, selling_price: 0, compare_at_price: null, reorder_level: 5, initial_stock: 0 });
      await onChanged();
    } catch (e) { push((e as Error).message, 'err'); }
  }

  function startEdit(v: AdminVariant) {
    setEditId(v.id);
    setEditDraft({
      sku: v.sku,
      size_value: v.size_value,
      color_value: v.color_value,
      cost_price: v.cost_price,
      selling_price: v.selling_price,
      compare_at_price: v.compare_at_price,
      reorder_level: v.reorder_level,
      status: v.status,
    });
  }

  async function saveEdit() {
    if (!editId) return;
    try {
      const body: Partial<VariantInput> = { ...editDraft };
      // Prices were already minor-units when loaded; only re-convert if string values appeared via input binding
      if (typeof body.selling_price === 'string') body.selling_price = toMinor(body.selling_price);
      if (typeof body.cost_price === 'string') body.cost_price = toMinor(body.cost_price);
      if (typeof body.compare_at_price === 'string') body.compare_at_price = toMinor(body.compare_at_price);
      await api.updateVariant(editId, body);
      push('Variant updated', 'ok');
      setEditId(null); setEditDraft({});
      await onChanged();
    } catch (e) { push((e as Error).message, 'err'); }
  }

  function askDelete(v: AdminVariant) {
    setConfirm({
      open: true,
      title: `Delete ${v.sku}?`,
      msg: 'Variants with order or stock history cannot be deleted — archive them instead.',
      onYes: async () => {
        setConfirm((c) => ({ ...c, open: false }));
        try {
          await api.deleteVariant(v.id);
          push('Variant deleted', 'ok');
          await onChanged();
        } catch (e) { push((e as Error).message, 'err'); }
      },
    });
  }

  return (
    <div className="detail-section">
      <div className="detail-section-head">
        <h3>Variants ({detail.variants.length})</h3>
        {!adding && (
          <button className="btn btn-sm" onClick={() => setAdding(true)}>
            <PlusIcon /> Add variant
          </button>
        )}
      </div>
      <div className="detail-section-body" style={{ padding: 0 }}>
        <table className="items">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Size</th>
              <th>Color</th>
              <th className="num">Cost</th>
              <th className="num">Price</th>
              <th className="num">Compare</th>
              <th className="num">On hand</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {detail.variants.map((v) => {
              const isEditing = editId === v.id;
              return (
                <tr key={v.id}>
                  {isEditing ? (
                    <>
                      <td><input className="text-mono" style={{ width: 140, padding: 6 }} value={editDraft.sku as string ?? ''} onChange={(e) => setEditDraft({ ...editDraft, sku: e.target.value })} /></td>
                      <td><input style={{ width: 60, padding: 6 }} value={editDraft.size_value as string ?? ''} onChange={(e) => setEditDraft({ ...editDraft, size_value: e.target.value })} /></td>
                      <td><input style={{ width: 80, padding: 6 }} value={editDraft.color_value as string ?? ''} onChange={(e) => setEditDraft({ ...editDraft, color_value: e.target.value })} /></td>
                      <td className="num"><input type="number" step="0.01" style={{ width: 90, padding: 6, textAlign: 'right' }} value={typeof editDraft.cost_price === 'number' ? toMajor(editDraft.cost_price) : editDraft.cost_price as unknown as string} onChange={(e) => setEditDraft({ ...editDraft, cost_price: e.target.value as unknown as number })} /></td>
                      <td className="num"><input type="number" step="0.01" style={{ width: 90, padding: 6, textAlign: 'right' }} value={typeof editDraft.selling_price === 'number' ? toMajor(editDraft.selling_price) : editDraft.selling_price as unknown as string} onChange={(e) => setEditDraft({ ...editDraft, selling_price: e.target.value as unknown as number })} /></td>
                      <td className="num"><input type="number" step="0.01" style={{ width: 90, padding: 6, textAlign: 'right' }} value={editDraft.compare_at_price == null ? '' : typeof editDraft.compare_at_price === 'number' ? toMajor(editDraft.compare_at_price) : editDraft.compare_at_price as string} onChange={(e) => setEditDraft({ ...editDraft, compare_at_price: e.target.value === '' ? null : (e.target.value as unknown as number) })} /></td>
                      <td className="num text-muted">{v.on_hand}</td>
                      <td>
                        <select value={editDraft.status ?? 'ACTIVE'} onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value as 'ACTIVE' | 'ARCHIVED' })} style={{ padding: 4 }}>
                          <option value="ACTIVE">Active</option>
                          <option value="ARCHIVED">Archived</option>
                        </select>
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button className="btn btn-sm" onClick={saveEdit}><CheckIcon /></button>
                          <button className="btn btn-sm btn-ghost" onClick={() => { setEditId(null); setEditDraft({}); }}><CloseIcon /></button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="text-mono" style={{ fontSize: 12 }}>{v.sku}</td>
                      <td>{v.size_value ?? '—'}</td>
                      <td>{v.color_value ?? '—'}</td>
                      <td className="num text-muted">{formatBDT(v.cost_price)}</td>
                      <td className="num" style={{ fontWeight: 500 }}>{formatBDT(v.selling_price)}</td>
                      <td className="num text-muted">{v.compare_at_price ? formatBDT(v.compare_at_price) : '—'}</td>
                      <td className="num">{v.on_hand}{v.reserved > 0 && <span className="text-muted" style={{ fontSize: 11 }}> ({v.reserved} res.)</span>}</td>
                      <td><span className={`badge ${statusBadge(v.status).cls}`}>{statusBadge(v.status).label}</span></td>
                      <td>
                        <div className="flex gap-1">
                          <button className="btn btn-sm btn-ghost" onClick={() => startEdit(v)}>Edit</button>
                          <button className="btn btn-sm btn-ghost" style={{ color: 'var(--err)' }} onClick={() => askDelete(v)}>Delete</button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {adding && (
              <tr style={{ background: '#fafaf7' }}>
                <td><input className="text-mono" style={{ width: 140, padding: 6 }} value={draft.sku ?? ''} onChange={(e) => setDraft({ ...draft, sku: e.target.value })} placeholder="auto if blank" /></td>
                <td><input style={{ width: 60, padding: 6 }} value={draft.size_value ?? ''} onChange={(e) => setDraft({ ...draft, size_value: e.target.value })} placeholder="M" /></td>
                <td><input style={{ width: 80, padding: 6 }} value={draft.color_value ?? ''} onChange={(e) => setDraft({ ...draft, color_value: e.target.value })} placeholder="Ivory" /></td>
                <td className="num"><input type="number" step="0.01" style={{ width: 90, padding: 6, textAlign: 'right' }} value={draft.cost_price as unknown as string ?? ''} onChange={(e) => setDraft({ ...draft, cost_price: e.target.value as unknown as number })} placeholder="0" /></td>
                <td className="num"><input type="number" step="0.01" style={{ width: 90, padding: 6, textAlign: 'right' }} value={draft.selling_price as unknown as string ?? ''} onChange={(e) => setDraft({ ...draft, selling_price: e.target.value as unknown as number })} placeholder="2890" /></td>
                <td className="num"><input type="number" step="0.01" style={{ width: 90, padding: 6, textAlign: 'right' }} value={draft.compare_at_price == null ? '' : draft.compare_at_price as unknown as string} onChange={(e) => setDraft({ ...draft, compare_at_price: e.target.value === '' ? null : (e.target.value as unknown as number) })} placeholder="—" /></td>
                <td className="num"><input type="number" style={{ width: 60, padding: 6, textAlign: 'right' }} value={draft.initial_stock ?? 0} onChange={(e) => setDraft({ ...draft, initial_stock: parseInt(e.target.value || '0', 10) })} /></td>
                <td><span className="text-muted" style={{ fontSize: 11 }}>Active</span></td>
                <td>
                  <div className="flex gap-1">
                    <button className="btn btn-sm" onClick={addVariant}><CheckIcon /></button>
                    <button className="btn btn-sm btn-ghost" onClick={() => setAdding(false)}><CloseIcon /></button>
                  </div>
                </td>
              </tr>
            )}
            {detail.variants.length === 0 && !adding && (
              <tr><td colSpan={9} className="empty">No variants yet. Click "Add variant" above.</td></tr>
            )}
          </tbody>
        </table>
        <div style={{ padding: 10, fontSize: 11, color: 'var(--ink-muted)', borderTop: '1px solid var(--line)' }}>
          Prices are in ৳ (taka). Initial stock only applies when creating a variant.
        </div>
      </div>
      <ConfirmDialog
        open={confirm.open} title={confirm.title} message={confirm.msg}
        danger confirmLabel="Delete"
        onConfirm={confirm.onYes}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
      />
    </div>
  );
}

// ================== Images Sub-section ==================
function ImagesSection({ detail, onChanged }: { detail: ProductDetail; onChanged: () => Promise<void> | void }) {
  const { push } = useToast();
  const [pending, setPending] = useState<string | null>(null);
  const [alt, setAlt] = useState('');
  const [busy, setBusy] = useState(false);

  async function add(urlToAdd?: string) {
    const u = urlToAdd ?? pending;
    if (!u) return;
    setBusy(true);
    try {
      await api.addProductImage(detail.id, {
        url: u, alt_en: alt || undefined,
        is_primary: detail.images.length === 0,
      });
      push('Image added', 'ok');
      setPending(null); setAlt('');
      await onChanged();
    } catch (e) {
      push((e as Error).message, 'err');
    } finally { setBusy(false); }
  }

  async function makePrimary(id: string) {
    try { await api.setPrimaryImage(id); push('Primary image set', 'ok'); await onChanged(); }
    catch (e) { push((e as Error).message, 'err'); }
  }

  async function remove(id: string) {
    try { await api.deleteImage(id); push('Image removed', 'ok'); await onChanged(); }
    catch (e) { push((e as Error).message, 'err'); }
  }

  return (
    <div className="detail-section">
      <div className="detail-section-head"><h3>Images ({detail.images.length})</h3></div>
      <div className="detail-section-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12, marginBottom: 20 }}>
          {detail.images.map((img) => (
            <div key={img.id} style={{ position: 'relative' }}>
              <img src={resolveImageUrl(img.url)} alt={img.alt_en ?? ''} style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 4, border: img.is_primary ? '2px solid var(--accent)' : '1px solid var(--line)' }} />
              {img.is_primary ? (
                <div style={{ position: 'absolute', top: 6, left: 6 }}>
                  <span className="badge ok" style={{ fontSize: 9 }}>PRIMARY</span>
                </div>
              ) : (
                <button className="btn btn-sm btn-outline" style={{ position: 'absolute', top: 6, left: 6, padding: '2px 6px', fontSize: 10 }} onClick={() => makePrimary(img.id)}>
                  Set primary
                </button>
              )}
              <button
                className="icon-btn"
                style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(255,255,255,0.9)' }}
                onClick={() => remove(img.id)}
                title="Remove image"
              >
                <CloseIcon />
              </button>
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
          <ImageUpload
            label="Upload or paste URL"
            value={pending}
            onChange={(u) => setPending(u)}
            hint="Drop a photo from your device, or paste a URL."
            aspect="3/4"
          />
          <div style={{ display: 'grid', gap: 10 }}>
            <label className="field" style={{ margin: 0 }}>
              <span>Alt text (for screen readers &amp; SEO)</span>
              <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Model wearing the ivory kameez" />
            </label>
            <button className="btn" onClick={() => add()} disabled={busy || !pending}>
              <PlusIcon /> {busy ? 'Adding…' : 'Add to gallery'}
            </button>
            <div className="hint" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              The first image is set as primary automatically.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
