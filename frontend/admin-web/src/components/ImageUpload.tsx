import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import { CloseIcon } from './Icons';

const API_BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:4000/api/v1';
// Files are served from the API origin (strip /api/v1 for the static /uploads route).
const FILE_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '');

export function resolveImageUrl(urlOrPath: string | null | undefined): string {
  if (!urlOrPath) return '';
  if (/^(https?:)?\/\//i.test(urlOrPath)) return urlOrPath;
  if (urlOrPath.startsWith('/uploads/')) return FILE_ORIGIN + urlOrPath;
  return urlOrPath;
}

interface Props {
  value: string | null | undefined;
  onChange: (newUrl: string | null) => void;
  label?: string;
  hint?: string;
  aspect?: string; // e.g. '3/4', '16/9'
  height?: number;
}

export default function ImageUpload({ value, onChange, label, hint, aspect, height = 160 }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  async function upload(file: File) {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be under 8 MB');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE}/uploads/image`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const body = await res.json().catch(() => ({ success: false, message: 'Upload failed' }));
      if (!res.ok || !body.success) throw new Error(body.message || `Upload failed (${res.status})`);
      onChange(body.data.url as string);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void upload(file);
    e.target.value = '';
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void upload(file);
  }

  function clear() {
    onChange(null);
    setError(null);
  }

  function applyUrl() {
    const v = urlDraft.trim();
    if (!v) return;
    onChange(v);
    setShowUrlInput(false);
    setUrlDraft('');
  }

  const resolved = resolveImageUrl(value);

  return (
    <div className="image-upload">
      {label && <div className="image-upload-label">{label}</div>}

      {resolved ? (
        <div className="image-upload-preview" style={aspect ? { aspectRatio: aspect } : { height }}>
          <img src={resolved} alt="" onError={() => setError('Could not load image — URL may be wrong')} />
          <button type="button" className="image-upload-remove" onClick={clear} title="Remove image">
            <CloseIcon />
          </button>
        </div>
      ) : (
        <label
          className={`image-upload-dropzone ${dragging ? 'dragging' : ''} ${uploading ? 'uploading' : ''}`}
          style={aspect ? { aspectRatio: aspect } : { height }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={onPick}
            disabled={uploading}
            style={{ display: 'none' }}
          />
          {uploading ? (
            <>
              <div className="spinner" style={{ margin: '0 auto 8px' }} />
              <span>Uploading…</span>
            </>
          ) : (
            <>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 6, opacity: 0.6 }}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <strong style={{ fontSize: 13 }}>Click to upload</strong>
              <span style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>or drag &amp; drop · JPG, PNG, WebP · max 8 MB</span>
            </>
          )}
        </label>
      )}

      {error && <div className="image-upload-error">{error}</div>}
      {hint && !error && <div className="image-upload-hint">{hint}</div>}

      <div className="image-upload-actions">
        {!resolved && !uploading && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => fileRef.current?.click()}>
            Choose file
          </button>
        )}
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowUrlInput((s) => !s)}>
          {showUrlInput ? 'Hide URL input' : 'Use URL instead'}
        </button>
      </div>

      {showUrlInput && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input
            type="url"
            placeholder="https://example.com/image.jpg"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyUrl(); } }}
            style={{ flex: 1, padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 4 }}
          />
          <button type="button" className="btn btn-sm" onClick={applyUrl} disabled={!urlDraft.trim()}>
            Use
          </button>
        </div>
      )}
    </div>
  );
}
