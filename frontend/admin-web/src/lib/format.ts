export function formatBDT(minor: number): string {
  const taka = minor / 100;
  return '৳' + taka.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function formatDate(ts: number | string): string {
  const d = new Date(typeof ts === 'string' ? Number(ts) : ts);
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(ts);
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PENDING_CONFIRMATION: { label: 'Pending', cls: 'warn' },
  CONFIRMED: { label: 'Confirmed', cls: 'info' },
  PROCESSING: { label: 'Processing', cls: 'info' },
  READY_TO_DISPATCH: { label: 'Ready', cls: 'info' },
  DISPATCHED: { label: 'Dispatched', cls: 'info' },
  DELIVERED: { label: 'Delivered', cls: 'ok' },
  ON_HOLD: { label: 'On hold', cls: 'warn' },
  CANCELLED: { label: 'Cancelled', cls: 'err' },
  RETURN_REQUESTED: { label: 'Return req.', cls: 'warn' },
  PARTIALLY_RETURNED: { label: 'Partial ret.', cls: 'warn' },
  RETURNED: { label: 'Returned', cls: 'muted' },

  PENDING: { label: 'Unpaid', cls: 'warn' },
  AWAITING_MANUAL_CONFIRMATION: { label: 'Awaiting', cls: 'warn' },
  PARTIALLY_PAID: { label: 'Partial', cls: 'info' },
  PAID: { label: 'Paid', cls: 'ok' },
  FAILED: { label: 'Failed', cls: 'err' },
  REFUNDED: { label: 'Refunded', cls: 'muted' },

  ACTIVE: { label: 'Active', cls: 'ok' },
  DRAFT: { label: 'Draft', cls: 'muted' },
  ARCHIVED: { label: 'Archived', cls: 'err' },
};

export function statusBadge(status: string): { label: string; cls: string } {
  return STATUS_BADGE[status] ?? { label: status, cls: 'muted' };
}

export function paymentMethodLabel(m: string): string {
  const map: Record<string, string> = {
    COD: 'Cash on Delivery',
    WHATSAPP_MANUAL: 'WhatsApp (manual)',
    POS_CASH: 'POS Cash',
    POS_OTHER_MANUAL: 'POS Other',
  };
  return map[m] ?? m;
}
