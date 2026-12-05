import { useEffect, useState } from 'react';
import { api, type HeroBanner, type HeroBannerInput } from '../lib/api';
import { useToast } from '../state/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { PlusIcon, CheckIcon, CloseIcon } from '../components/Icons';
import ImageUpload, { resolveImageUrl } from '../components/ImageUpload';

const MAX = 4;

type Draft = HeroBannerInput;

// Zod .url() rejects empty strings — send null for blank optional URLs/text.
function normalize(patch: Partial<HeroBannerInput>): Partial<HeroBannerInput> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (typeof v === 'string' && v.trim() === '' && k !== 'image_url') out[k] = null;
    else out[k] = v;
  }
  return out as Partial<HeroBannerInput>;
}

function blank(sortOrder: number): Draft {
  return {
    eyebrow_en: '', eyebrow_bn: '',
    title_en: '', title_bn: '',
    subtitle_en: '', subtitle_bn: '',
    image_url: '',
    mobile_image_url: '',
    cta_label_en: '', cta_label_bn: '', cta_url: '',
    cta2_label_en: '', cta2_label_bn: '', cta2_url: '',
    sort_order: sortOrder,
    status: 'ACTIVE',
  };
}

export default function HeroSlidesPage() {
  const { push } = useToast();
  const [items, setItems] = useState<HeroBanner[] | null>(null);
  const [openIdx, setOpenIdx] = useState<number>(0);
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState<Draft | null>(null);
  const [confirm, setConfirm] = useState<{ open: boolean; onYes: () => void; title: string; msg: string }>({
    open: false, onYes: () => undefined, title: '', msg: '',
  });

  useEffect(() => {
    setItems(null);
    api.listBanners().then((list) => {
      setItems(list);
      if (list.length > 0 && openIdx >= list.length) setOpenIdx(0);
    }).catch(() => setItems([]));
  }, [reload]);

  async function save(id: string, patch: Partial<HeroBannerInput>) {
    try {
      await api.updateBanner(id, normalize(patch));
      push('Slide saved', 'ok');
      setReload((n) => n + 1);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  async function createSlide() {
    if (!adding) return;
    if (!adding.image_url?.trim()) { push('Background image URL is required', 'err'); return; }
    try {
      await api.createBanner(normalize(adding) as HeroBannerInput);
      push('Slide created', 'ok');
      setAdding(null);
      setReload((n) => n + 1);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  function askDelete(b: HeroBanner) {
    setConfirm({
      open: true,
      title: 'Delete this slide?',
      msg: 'It will no longer appear on the storefront. This cannot be undone.',
      onYes: async () => {
        setConfirm((x) => ({ ...x, open: false }));
        try {
          await api.deleteBanner(b.id);
          push('Slide deleted', 'ok');
          setReload((n) => n + 1);
        } catch (e) { push((e as Error).message, 'err'); }
      },
    });
  }

  if (!items) return <div className="spinner" />;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Hero Slides</h2>
          <p>Edit what appears on the storefront home-page hero (up to {MAX} slides, auto-rotating).</p>
        </div>
        {items.length < MAX && !adding && (
          <button className="btn" onClick={() => setAdding(blank(items.length))}>
            <PlusIcon /> Add slide ({items.length}/{MAX})
          </button>
        )}
      </div>

      {items.length === 0 && !adding && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>No slides yet</h3>
          <p>Add your first hero slide to replace the storefront's default copy.</p>
          <button className="btn" onClick={() => setAdding(blank(0))}><PlusIcon /> Create first slide</button>
        </div>
      )}

      {adding && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'var(--accent)' }}>
          <h3 style={{ marginTop: 0 }}>New slide</h3>
          <SlideForm
            draft={adding}
            onChange={setAdding}
            onCancel={() => setAdding(null)}
            onSave={createSlide}
            saveLabel="Create slide"
          />
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="tabs" style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--line)', overflowX: 'auto' }}>
            {items.map((b, i) => (
              <button key={b.id} type="button" onClick={() => setOpenIdx(i)}
                style={{
                  padding: '10px 16px', background: 'none', border: 'none',
                  borderBottom: openIdx === i ? '2px solid var(--ink)' : '2px solid transparent',
                  color: openIdx === i ? 'var(--ink)' : 'var(--ink-muted)',
                  fontWeight: openIdx === i ? 600 : 500, cursor: 'pointer', fontSize: 13, whiteSpace: 'nowrap',
                }}
              >
                Slide {i + 1}{b.status === 'ARCHIVED' ? ' · archived' : ''}
              </button>
            ))}
          </div>

          {items[openIdx] && (
            <SlideEditor
              key={items[openIdx].id}
              banner={items[openIdx]}
              onSave={(patch) => save(items[openIdx].id, patch)}
              onDelete={() => askDelete(items[openIdx])}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={confirm.open} title={confirm.title} message={confirm.msg}
        danger confirmLabel="Delete"
        onConfirm={confirm.onYes}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
      />
    </>
  );
}

/* ------------------- Editor for existing slide ------------------- */

function SlideEditor({ banner, onSave, onDelete }: {
  banner: HeroBanner;
  onSave: (patch: Partial<HeroBannerInput>) => void | Promise<void>;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState<Draft>({
    eyebrow_en: banner.eyebrow_en ?? '',
    eyebrow_bn: banner.eyebrow_bn ?? '',
    title_en: banner.title_en ?? '',
    title_bn: banner.title_bn ?? '',
    subtitle_en: banner.subtitle_en ?? '',
    subtitle_bn: banner.subtitle_bn ?? '',
    image_url: banner.image_url,
    mobile_image_url: banner.mobile_image_url ?? '',
    cta_label_en: banner.cta_label_en ?? '', cta_label_bn: banner.cta_label_bn ?? '', cta_url: banner.cta_url ?? '',
    cta2_label_en: banner.cta2_label_en ?? '', cta2_label_bn: banner.cta2_label_bn ?? '', cta2_url: banner.cta2_url ?? '',
    sort_order: banner.sort_order,
    status: banner.status,
  });

  return (
    <div className="card">
      <SlideForm
        draft={draft}
        onChange={setDraft}
        onSave={() => onSave(draft)}
        onCancel={() => setDraft({ ...draft })}
        onDelete={onDelete}
        saveLabel="Save changes"
      />
    </div>
  );
}

/* ------------------- Shared form ------------------- */

function SlideForm({
  draft, onChange, onSave, onCancel, onDelete, saveLabel,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
  onSave: () => void | Promise<void>;
  onCancel: () => void;
  onDelete?: () => void;
  saveLabel: string;
}) {
  function set<K extends keyof Draft>(k: K, v: Draft[K]) { onChange({ ...draft, [k]: v }); }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
      <div style={{ display: 'grid', gap: 14 }}>
        <SectionTitle>Background image</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
          <ImageUpload
            label="Desktop background (required)"
            value={draft.image_url}
            onChange={(u) => set('image_url', u ?? '')}
            aspect="16/9"
            hint="Recommended at least 1600×900, JPG or WebP."
          />
          <ImageUpload
            label="Mobile background (optional)"
            value={draft.mobile_image_url}
            onChange={(u) => set('mobile_image_url', u)}
            aspect="3/4"
            hint="Tall crop for phones. Falls back to desktop if blank."
          />
        </div>

        <SectionTitle>Text</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="field">
            <span>Eyebrow (EN)</span>
            <input value={draft.eyebrow_en ?? ''} onChange={(e) => set('eyebrow_en', e.target.value)}
              placeholder="THE WINTER EDIT" />
          </label>
          <label className="field">
            <span>Eyebrow (BN)</span>
            <input value={draft.eyebrow_bn ?? ''} onChange={(e) => set('eyebrow_bn', e.target.value)}
              placeholder="শীত সংস্করণ" />
          </label>
          <label className="field">
            <span>Headline (EN)</span>
            <input value={draft.title_en ?? ''} onChange={(e) => set('title_en', e.target.value)}
              placeholder="Winter Edit 2026" />
          </label>
          <label className="field">
            <span>Headline (BN)</span>
            <input value={draft.title_bn ?? ''} onChange={(e) => set('title_bn', e.target.value)}
              placeholder="শীত সংস্করণ ২০২৬" />
          </label>
          <label className="field">
            <span>Sub-line (EN)</span>
            <input value={draft.subtitle_en ?? ''} onChange={(e) => set('subtitle_en', e.target.value)}
              placeholder="Heritage weaves. Modern silhouettes." />
          </label>
          <label className="field">
            <span>Sub-line (BN)</span>
            <input value={draft.subtitle_bn ?? ''} onChange={(e) => set('subtitle_bn', e.target.value)}
              placeholder="ঐতিহ্যের বুনন। আধুনিক সিলুয়েট।" />
          </label>
        </div>

        <SectionTitle>Primary button</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <label className="field">
            <span>Label (EN)</span>
            <input value={draft.cta_label_en ?? ''} onChange={(e) => set('cta_label_en', e.target.value)}
              placeholder="Shop Women" />
          </label>
          <label className="field">
            <span>Label (BN)</span>
            <input value={draft.cta_label_bn ?? ''} onChange={(e) => set('cta_label_bn', e.target.value)}
              placeholder="মহিলাদের কিনুন" />
          </label>
          <label className="field">
            <span>Link</span>
            <input value={draft.cta_url ?? ''} onChange={(e) => set('cta_url', e.target.value)}
              placeholder="/shop/women" />
          </label>
        </div>

        <SectionTitle>Secondary button (optional)</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <label className="field">
            <span>Label (EN)</span>
            <input value={draft.cta2_label_en ?? ''} onChange={(e) => set('cta2_label_en', e.target.value)}
              placeholder="Our Story" />
          </label>
          <label className="field">
            <span>Label (BN)</span>
            <input value={draft.cta2_label_bn ?? ''} onChange={(e) => set('cta2_label_bn', e.target.value)}
              placeholder="আমাদের গল্প" />
          </label>
          <label className="field">
            <span>Link</span>
            <input value={draft.cta2_url ?? ''} onChange={(e) => set('cta2_url', e.target.value)}
              placeholder="/page/about" />
          </label>
        </div>

        <SectionTitle>Settings</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="field">
            <span>Sort order (lower first)</span>
            <input type="number" value={draft.sort_order ?? 0}
              onChange={(e) => set('sort_order', parseInt(e.target.value || '0', 10))} />
          </label>
          <label className="field">
            <span>Status</span>
            <select value={draft.status ?? 'ACTIVE'} onChange={(e) => set('status', e.target.value as 'ACTIVE' | 'ARCHIVED')}>
              <option value="ACTIVE">Active (shown)</option>
              <option value="ARCHIVED">Archived (hidden)</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button className="btn" onClick={onSave}><CheckIcon /> {saveLabel}</button>
          <button className="btn btn-ghost" onClick={onCancel}><CloseIcon /> Reset</button>
          <span style={{ flex: 1 }} />
          {onDelete && (
            <button className="btn btn-ghost" style={{ color: 'var(--err)' }} onClick={onDelete}>
              Delete slide
            </button>
          )}
        </div>
      </div>

      {/* ----- Live preview column ----- */}
      <aside>
        <SectionTitle>Preview</SectionTitle>
        <div style={{
          position: 'relative', borderRadius: 8, overflow: 'hidden',
          aspectRatio: '3/4', background: '#d5cdbe',
          backgroundImage: draft.image_url ? `url(${resolveImageUrl(draft.image_url)})` : undefined,
          backgroundSize: 'cover', backgroundPosition: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        }}>
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.45) 100%)',
            display: 'flex', flexDirection: 'column',
            justifyContent: 'center', alignItems: 'center',
            textAlign: 'center', padding: 24, color: '#fff',
          }}>
            {draft.eyebrow_en && (
              <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 10, color: '#f3e9d3' }}>
                {draft.eyebrow_en}
              </div>
            )}
            <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 28, lineHeight: 1.1, fontWeight: 500 }}>
              {draft.title_en || 'Headline'}
            </div>
            {draft.subtitle_en && (
              <div style={{ fontSize: 11, marginTop: 10, opacity: 0.9, maxWidth: 220 }}>
                {draft.subtitle_en}
              </div>
            )}
            <div style={{ display: 'flex', gap: 6, marginTop: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
              {draft.cta_label_en && (
                <span style={{ background: '#1a1612', color: '#fff', padding: '7px 14px', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  {draft.cta_label_en}
                </span>
              )}
              {draft.cta2_label_en && (
                <span style={{ background: 'transparent', color: '#fff', padding: '6px 13px', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', border: '1px solid rgba(255,255,255,0.9)' }}>
                  {draft.cta2_label_en}
                </span>
              )}
            </div>
          </div>
        </div>
        <p className="text-muted" style={{ fontSize: 11, marginTop: 10 }}>
          Live preview. Save to publish — storefront picks up the change on next page load.
        </p>
      </aside>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 600, letterSpacing: '0.1em',
      textTransform: 'uppercase', color: 'var(--ink-muted)',
      borderBottom: '1px solid var(--line)', paddingBottom: 4, marginTop: 6,
    }}>
      {children}
    </div>
  );
}
