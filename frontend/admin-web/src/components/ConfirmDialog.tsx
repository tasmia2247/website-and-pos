import { useEffect } from 'react';

export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', danger = false,
  extraLabel, onExtra,
  onConfirm, onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  extraLabel?: string;
  onExtra?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Enter' && open) onConfirm();
    }
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onConfirm, onCancel]);

  if (!open) return null;
  return (
    <>
      <div className="backdrop open" onClick={onCancel} />
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        background: '#fff', borderRadius: 8, boxShadow: 'var(--shadow)',
        padding: 24, width: 420, maxWidth: '92vw', zIndex: 700,
      }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>{title}</h3>
        <p style={{ margin: '0 0 20px', color: 'var(--ink-muted)', fontSize: 13 }}>{message}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
          {extraLabel && onExtra && (
            <button className="btn btn-outline btn-sm" onClick={onExtra} autoFocus>
              {extraLabel}
            </button>
          )}
          <button className={`btn btn-sm ${danger ? 'btn-danger' : ''}`} onClick={onConfirm} autoFocus={!extraLabel}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}
