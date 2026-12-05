import { useEffect, useState } from 'react';
import { api, ApiError, type AdminCategory, type CategoryInput } from '../lib/api';
import { useToast } from '../state/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { PlusIcon, CheckIcon, CloseIcon } from '../components/Icons';
import ImageUpload, { resolveImageUrl } from '../components/ImageUpload';

export default function CategoriesPage() {
  const { push } = useToast();
  const [items, setItems] = useState<AdminCategory[] | null>(null);
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<CategoryInput>({ name_en: '', name_bn: '', slug: '', image_key: '', sort_order: 0 });
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<CategoryInput>>({});
  const [confirm, setConfirm] = useState<{
    open: boolean; onYes: () => void; title: string; msg: string;
    confirmLabel?: string; extraLabel?: string; onExtra?: () => void;
  }>({
    open: false, onYes: () => undefined, title: '', msg: '',
  });

  useEffect(() => {
    setItems(null);
    fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000/api/v1'}/admin/categories`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
    })
      .then((r) => r.json())
      .then((b) => setItems(b.data ?? []))
      .catch(() => setItems([]));
  }, [reload]);

  async function create() {
    if (!draft.name_en || draft.name_en.trim().length < 2) {
      push('Name is required (min 2 chars)', 'err'); return;
    }
    try {
      await api.createCategory({
        ...draft,
        slug: draft.slug?.trim() || undefined,
        image_key: draft.image_key?.trim() || null,
        sort_order: draft.sort_order ?? undefined,
      });
      push('Category created', 'ok');
      setAdding(false);
      setDraft({ name_en: '', name_bn: '', slug: '', image_key: '', sort_order: 0 });
      setReload((n) => n + 1);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  function startEdit(c: AdminCategory) {
    setEditId(c.id);
    setEditDraft({
      name_en: c.name_en,
      name_bn: c.name_bn ?? '',
      slug: c.slug,
      image_key: c.image_key ?? '',
      sort_order: c.sort_order,
      status: c.status,
    });
  }

  async function saveEdit() {
    if (!editId) return;
    try {
      await api.updateCategory(editId, editDraft);
      push('Category updated', 'ok');
      setEditId(null); setEditDraft({});
      setReload((n) => n + 1);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  async function doDelete(c: AdminCategory, force: boolean) {
    try {
      const r = await api.deleteCategory(c.id, { force });
      push(
        force && r.detached_products
          ? `Deleted (also removed from ${r.detached_products} product${r.detached_products === 1 ? '' : 's'})`
          : 'Category deleted',
        'ok'
      );
      setReload((n) => n + 1);
    } catch (e) {
      const err = e as ApiError;
      // If the server told us WHY (CATEGORY_IN_USE), open the richer dialog.
      const details = (err.details as { code?: string; product_count?: number } | undefined);
      if (err.status === 409 && details?.code === 'CATEGORY_IN_USE') {
        openInUseDialog(c, details.product_count ?? 0);
      } else {
        push(err.message, 'err');
      }
    }
  }

  async function archive(c: AdminCategory) {
    try {
      await api.updateCategory(c.id, { status: 'ARCHIVED' });
      push('Category archived — hidden from storefront', 'ok');
      setReload((n) => n + 1);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  function openInUseDialog(c: AdminCategory, count: number) {
    setConfirm({
      open: true,
      title: `"${c.name_en}" is used by ${count} product${count === 1 ? '' : 's'}`,
      msg: `Archiving hides it from the storefront but keeps product links intact (recommended). Force delete removes it from all ${count} product${count === 1 ? '' : 's'} and cannot be undone.`,
      onYes: async () => {
        setConfirm((x) => ({ ...x, open: false }));
        await doDelete(c, true);
      },
      confirmLabel: 'Force delete',
      extraLabel: 'Archive instead',
      onExtra: async () => {
        setConfirm((x) => ({ ...x, open: false }));
        await archive(c);
      },
    });
  }

  function askDelete(c: AdminCategory) {
    setConfirm({
      open: true,
      title: `Delete "${c.name_en}"?`,
      msg: 'If this category is linked to any products or sub-categories, you will get an option to archive or force-delete.',
      onYes: async () => {
        setConfirm((x) => ({ ...x, open: false }));
        await doDelete(c, false);
      },
    });
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Categories</h2>
          <p>Navigation categories for the storefront.</p>
        </div>
        {!adding && (
          <button className="btn" onClick={() => setAdding(true)}>
            <PlusIcon /> New category
          </button>
        )}
      </div>

      <div className="table-wrap">
        {!items && <div className="spinner" />}
        {items && (
          <table className="data">
            <thead>
              <tr>
                <th></th>
                <th>Name (EN)</th>
                <th>Name (BN)</th>
                <th>Slug</th>
                <th className="num">Order</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {adding && (
                <tr style={{ background: '#fafaf7' }}>
                  <td style={{ width: 110 }}>
                    <ImageUpload
                      value={draft.image_key}
                      onChange={(u) => setDraft({ ...draft, image_key: u ?? '' })}
                      height={70}
                    />
                  </td>
                  <td><input style={{ width: '100%', padding: 6 }} value={draft.name_en} onChange={(e) => setDraft({ ...draft, name_en: e.target.value })} placeholder="Women" autoFocus /></td>
                  <td><input style={{ width: '100%', padding: 6 }} value={draft.name_bn ?? ''} onChange={(e) => setDraft({ ...draft, name_bn: e.target.value })} placeholder="নারী" /></td>
                  <td><input style={{ width: '100%', padding: 6 }} value={draft.slug ?? ''} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="auto" /></td>
                  <td className="num"><input type="number" style={{ width: 60, padding: 6, textAlign: 'right' }} value={draft.sort_order ?? 0} onChange={(e) => setDraft({ ...draft, sort_order: parseInt(e.target.value || '0', 10) })} /></td>
                  <td><span className="badge ok">ACTIVE</span></td>
                  <td>
                    <div className="flex gap-1">
                      <button className="btn btn-sm" onClick={create}><CheckIcon /></button>
                      <button className="btn btn-sm btn-ghost" onClick={() => { setAdding(false); setDraft({ name_en: '', name_bn: '', slug: '', image_key: '', sort_order: 0 }); }}><CloseIcon /></button>
                    </div>
                  </td>
                </tr>
              )}
              {items.map((c) => {
                const isEditing = editId === c.id;
                return (
                  <tr key={c.id}>
                    {isEditing ? (
                      <>
                        <td style={{ width: 110 }}>
                          <ImageUpload
                            value={editDraft.image_key}
                            onChange={(u) => setEditDraft({ ...editDraft, image_key: u ?? '' })}
                            height={70}
                          />
                        </td>
                        <td><input style={{ width: '100%', padding: 6 }} value={editDraft.name_en ?? ''} onChange={(e) => setEditDraft({ ...editDraft, name_en: e.target.value })} /></td>
                        <td><input style={{ width: '100%', padding: 6 }} value={editDraft.name_bn ?? ''} onChange={(e) => setEditDraft({ ...editDraft, name_bn: e.target.value })} /></td>
                        <td><input style={{ width: '100%', padding: 6 }} value={editDraft.slug ?? ''} onChange={(e) => setEditDraft({ ...editDraft, slug: e.target.value })} /></td>
                        <td className="num"><input type="number" style={{ width: 60, padding: 6, textAlign: 'right' }} value={editDraft.sort_order ?? 0} onChange={(e) => setEditDraft({ ...editDraft, sort_order: parseInt(e.target.value || '0', 10) })} /></td>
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
                        <td>{c.image_key && <img src={resolveImageUrl(c.image_key)} className="thumb" alt="" />}</td>
                        <td style={{ fontWeight: 500 }}>{c.name_en}</td>
                        <td className="text-muted">{c.name_bn ?? '—'}</td>
                        <td className="text-mono text-muted">/{c.slug}</td>
                        <td className="num">{c.sort_order}</td>
                        <td><span className={`badge ${c.status === 'ACTIVE' ? 'ok' : 'muted'}`}>{c.status}</span></td>
                        <td>
                          <div className="flex gap-1">
                            <button className="btn btn-sm btn-ghost" onClick={() => startEdit(c)}>Edit</button>
                            <button className="btn btn-sm btn-ghost" style={{ color: 'var(--err)' }} onClick={() => askDelete(c)}>Delete</button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
              {items.length === 0 && !adding && (
                <tr><td colSpan={7} className="empty"><h3>No categories yet</h3></td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={confirm.open} title={confirm.title} message={confirm.msg}
        danger confirmLabel={confirm.confirmLabel ?? 'Delete'}
        extraLabel={confirm.extraLabel} onExtra={confirm.onExtra}
        onConfirm={confirm.onYes}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
      />
    </>
  );
}
