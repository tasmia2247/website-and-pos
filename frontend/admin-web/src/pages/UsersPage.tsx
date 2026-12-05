import { useEffect, useMemo, useState } from 'react';
import {
  api, type StaffUser, type StaffUserInput,
  type AdminRole, type AuditEntry,
} from '../lib/api';
import { useAuth } from '../state/AuthContext';
import { useToast } from '../state/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { PlusIcon, CloseIcon, CheckIcon } from '../components/Icons';

type Tab = 'users' | 'roles' | 'audit';

export default function UsersPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>('users');

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Users &amp; access</h2>
          <p>Staff accounts, roles and audit log (SRS §4, §19).</p>
        </div>
      </div>

      <div className="tabs" style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--line)' }}>
        <TabBtn label="Users" active={tab === 'users'} onClick={() => setTab('users')} />
        {can('users.manage_roles') && (
          <TabBtn label="Roles" active={tab === 'roles'} onClick={() => setTab('roles')} />
        )}
        <TabBtn label="Audit log" active={tab === 'audit'} onClick={() => setTab('audit')} />
      </div>

      {tab === 'users' && <UsersTab />}
      {tab === 'roles' && can('users.manage_roles') && <RolesTab />}
      {tab === 'audit' && <AuditTab />}
    </>
  );
}

function TabBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={active ? 'tab-btn active' : 'tab-btn'}
      onClick={onClick}
      style={{
        padding: '10px 16px',
        background: 'none',
        border: 'none',
        borderBottom: active ? '2px solid var(--ink)' : '2px solid transparent',
        color: active ? 'var(--ink)' : 'var(--muted)',
        fontWeight: active ? 600 : 500,
        cursor: 'pointer',
        fontSize: 14,
      }}
    >
      {label}
    </button>
  );
}

/* ============================= USERS TAB ============================== */

function UsersTab() {
  const { can } = useAuth();
  const { push } = useToast();
  const [items, setItems] = useState<StaffUser[] | null>(null);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [q, setQ] = useState('');
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState<StaffUser | 'new' | null>(null);
  const [confirm, setConfirm] = useState<{ open: boolean; onYes: () => void; title: string; msg: string }>({
    open: false, onYes: () => undefined, title: '', msg: '',
  });

  useEffect(() => {
    setItems(null);
    api.listUsers(q || undefined).then((r) => setItems(r.items)).catch(() => setItems([]));
  }, [reload, q]);

  useEffect(() => {
    api.listRoles().then(setRoles).catch(() => undefined);
  }, []);

  function askDeactivate(u: StaffUser) {
    setConfirm({
      open: true,
      title: `Deactivate ${u.name}?`,
      msg: 'This user will no longer be able to sign in. Their audit history is kept.',
      onYes: async () => {
        setConfirm((x) => ({ ...x, open: false }));
        try {
          await api.deactivateUser(u.id);
          push('User deactivated', 'ok');
          setReload((n) => n + 1);
        } catch (e) { push((e as Error).message, 'err'); }
      },
    });
  }

  return (
    <>
      <div className="toolbar" style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          type="search" placeholder="Search by name, email or mobile"
          value={q} onChange={(e) => setQ(e.target.value)}
          style={{ padding: 8, minWidth: 280 }}
        />
        <span style={{ flex: 1 }} />
        {can('users.manage') && (
          <button className="btn" onClick={() => setEditing('new')}>
            <PlusIcon /> Invite user
          </button>
        )}
      </div>

      <div className="table-wrap">
        {!items && <div className="spinner" />}
        {items && (
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email / mobile</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Last login</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>{u.name}</td>
                  <td>
                    <div>{u.email ?? <span className="text-muted">—</span>}</div>
                    <div className="text-mono text-muted" style={{ fontSize: 12 }}>{u.mobile ?? ''}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {u.roles.map((r) => (
                        <span key={r.id} className="badge muted" style={{ fontSize: 11 }}>{r.name}</span>
                      ))}
                      {u.roles.length === 0 && <span className="text-muted">—</span>}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${u.status === 'ACTIVE' ? 'ok' : u.status === 'INVITED' ? 'warn' : 'muted'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="text-muted" style={{ fontSize: 12 }}>
                    {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '—'}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      {can('users.manage') && (
                        <>
                          <button className="btn btn-sm btn-ghost" onClick={() => setEditing(u)}>Edit</button>
                          {u.status !== 'DEACTIVATED' && (
                            <button className="btn btn-sm btn-ghost" style={{ color: 'var(--err)' }} onClick={() => askDeactivate(u)}>
                              Deactivate
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={6} className="empty"><h3>No users</h3></td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <UserModal
          mode={editing === 'new' ? 'create' : 'edit'}
          user={editing === 'new' ? null : editing}
          roles={roles}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setReload((n) => n + 1); }}
        />
      )}

      <ConfirmDialog
        open={confirm.open} title={confirm.title} message={confirm.msg}
        danger confirmLabel="Deactivate"
        onConfirm={confirm.onYes}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
      />
    </>
  );
}

function UserModal({
  mode, user, roles, onClose, onSaved,
}: {
  mode: 'create' | 'edit';
  user: StaffUser | null;
  roles: AdminRole[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { push } = useToast();
  const [draft, setDraft] = useState<StaffUserInput>(() => ({
    name: user?.name ?? '',
    email: user?.email ?? '',
    mobile: user?.mobile ?? '',
    status: user?.status ?? 'ACTIVE',
    role_ids: user?.roles.map((r) => r.id) ?? [],
    password: '',
  }));
  const [saving, setSaving] = useState(false);

  function toggleRole(id: string) {
    setDraft((d) => {
      const has = d.role_ids?.includes(id);
      return {
        ...d,
        role_ids: has
          ? (d.role_ids ?? []).filter((x) => x !== id)
          : [...(d.role_ids ?? []), id],
      };
    });
  }

  async function save() {
    if (!draft.name || draft.name.trim().length < 2) { push('Name is required', 'err'); return; }
    if (mode === 'create' && !draft.email && !draft.mobile) {
      push('Email or mobile is required', 'err'); return;
    }
    if (mode === 'create' && (!draft.password || draft.password.length < 8)) {
      push('Password must be at least 8 characters', 'err'); return;
    }
    setSaving(true);
    try {
      const payload: StaffUserInput = {
        name: draft.name.trim(),
        email: draft.email?.trim() || null,
        mobile: draft.mobile?.trim() || null,
        status: draft.status,
        role_ids: draft.role_ids,
      };
      if (draft.password) payload.password = draft.password;

      if (mode === 'create') {
        await api.createUser(payload);
        push('User invited', 'ok');
      } else if (user) {
        await api.updateUser(user.id, payload);
        push('User updated', 'ok');
      }
      onSaved();
    } catch (e) {
      push((e as Error).message, 'err');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-head">
          <h3>{mode === 'create' ? 'Invite staff member' : `Edit — ${user?.name}`}</h3>
          <button className="btn btn-sm btn-ghost" onClick={onClose}><CloseIcon /></button>
        </div>
        <div className="modal-body" style={{ display: 'grid', gap: 12 }}>
          <label className="field">
            <span>Full name</span>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label className="field">
              <span>Email</span>
              <input type="email" value={draft.email ?? ''} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
            </label>
            <label className="field">
              <span>Mobile</span>
              <input value={draft.mobile ?? ''} onChange={(e) => setDraft({ ...draft, mobile: e.target.value })} placeholder="+8801…" />
            </label>
          </div>
          <label className="field">
            <span>{mode === 'create' ? 'Temporary password' : 'New password (leave blank to keep current)'}</span>
            <input type="password" value={draft.password ?? ''} onChange={(e) => setDraft({ ...draft, password: e.target.value })} placeholder="min 8 characters" />
          </label>
          <label className="field">
            <span>Status</span>
            <select value={draft.status ?? 'ACTIVE'} onChange={(e) => setDraft({ ...draft, status: e.target.value as StaffUser['status'] })}>
              <option value="ACTIVE">Active</option>
              <option value="INVITED">Invited</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>
          </label>
          <div className="field">
            <span>Roles</span>
            <div style={{ display: 'grid', gap: 6, border: '1px solid var(--line)', padding: 10, borderRadius: 6 }}>
              {roles.map((r) => {
                const checked = draft.role_ids?.includes(r.id) ?? false;
                return (
                  <label key={r.id} style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="checkbox" checked={checked} onChange={() => toggleRole(r.id)} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>{r.name}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>{r.description ?? r.code}</div>
                    </div>
                  </label>
                );
              })}
              {roles.length === 0 && <span className="text-muted">No roles — create one in the Roles tab.</span>}
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={saving} onClick={save}>
            {saving ? 'Saving…' : mode === 'create' ? 'Create user' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================= ROLES TAB ============================== */

function RolesTab() {
  const { push } = useToast();
  const [roles, setRoles] = useState<AdminRole[] | null>(null);
  const [perms, setPerms] = useState<Array<{ code: string; module: string; action: string; description: string; sensitive?: boolean }>>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState(false);
  const [newRole, setNewRole] = useState({ code: '', name: '', description: '' });
  const [confirm, setConfirm] = useState<{ open: boolean; onYes: () => void; title: string; msg: string }>({
    open: false, onYes: () => undefined, title: '', msg: '',
  });

  useEffect(() => {
    setRoles(null);
    api.listRoles().then((r) => {
      setRoles(r);
      if (!selectedId && r.length) setSelectedId(r[0].id);
    }).catch(() => setRoles([]));
  }, [reload]);

  useEffect(() => {
    api.listPermissionsCatalogue().then(setPerms).catch(() => undefined);
  }, []);

  const selected = roles?.find((r) => r.id === selectedId) ?? null;

  useEffect(() => {
    if (selected) setDirty(new Set(selected.permission_codes));
  }, [selected?.id]);

  const byModule = useMemo(() => {
    const m: Record<string, typeof perms> = {};
    for (const p of perms) {
      (m[p.module] ??= []).push(p);
    }
    return m;
  }, [perms]);

  function togglePerm(code: string) {
    setDirty((d) => {
      const copy = new Set(d);
      if (copy.has(code)) copy.delete(code); else copy.add(code);
      return copy;
    });
  }

  function toggleModule(codes: string[]) {
    setDirty((d) => {
      const copy = new Set(d);
      const allOn = codes.every((c) => copy.has(c));
      if (allOn) codes.forEach((c) => copy.delete(c));
      else codes.forEach((c) => copy.add(c));
      return copy;
    });
  }

  const hasChanges = useMemo(() => {
    if (!selected) return false;
    const current = new Set(selected.permission_codes);
    if (current.size !== dirty.size) return true;
    for (const c of current) if (!dirty.has(c)) return true;
    return false;
  }, [selected, dirty]);

  async function saveRole() {
    if (!selected) return;
    try {
      await api.updateRolePermissions(selected.id, Array.from(dirty));
      push('Role permissions saved', 'ok');
      setReload((n) => n + 1);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  async function createRole() {
    if (!newRole.code.match(/^[A-Z0-9_]+$/)) { push('Code must be UPPER_SNAKE_CASE', 'err'); return; }
    if (newRole.name.trim().length < 2) { push('Name is required', 'err'); return; }
    try {
      const r = await api.createRole({
        code: newRole.code.trim(),
        name: newRole.name.trim(),
        description: newRole.description.trim() || undefined,
      });
      push('Role created', 'ok');
      setAdding(false);
      setNewRole({ code: '', name: '', description: '' });
      setReload((n) => n + 1);
      setSelectedId(r.id);
    } catch (e) { push((e as Error).message, 'err'); }
  }

  function askDeleteRole(r: AdminRole) {
    setConfirm({
      open: true,
      title: `Delete role "${r.name}"?`,
      msg: r.user_count > 0
        ? `This role is assigned to ${r.user_count} user(s). Remove it from all users first.`
        : 'This action cannot be undone.',
      onYes: async () => {
        setConfirm((x) => ({ ...x, open: false }));
        try {
          await api.deleteRole(r.id);
          push('Role deleted', 'ok');
          setSelectedId(null);
          setReload((n) => n + 1);
        } catch (e) { push((e as Error).message, 'err'); }
      },
    });
  }

  const isSuperAdmin = selected?.code === 'SUPER_ADMIN';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16, alignItems: 'start' }}>
      <aside className="card" style={{ padding: 0 }}>
        <div style={{ padding: 12, borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong style={{ flex: 1 }}>Roles</strong>
          <button className="btn btn-sm" onClick={() => setAdding(true)}><PlusIcon /></button>
        </div>
        <div style={{ maxHeight: 520, overflow: 'auto' }}>
          {adding && (
            <div style={{ padding: 10, borderBottom: '1px solid var(--line)', background: '#fafaf7', display: 'grid', gap: 6 }}>
              <input placeholder="CODE_UPPER_SNAKE" value={newRole.code} onChange={(e) => setNewRole({ ...newRole, code: e.target.value.toUpperCase() })} style={{ padding: 6 }} />
              <input placeholder="Display name" value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} style={{ padding: 6 }} />
              <input placeholder="Description (optional)" value={newRole.description} onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} style={{ padding: 6 }} />
              <div className="flex gap-1">
                <button className="btn btn-sm" onClick={createRole}><CheckIcon /></button>
                <button className="btn btn-sm btn-ghost" onClick={() => { setAdding(false); setNewRole({ code: '', name: '', description: '' }); }}><CloseIcon /></button>
              </div>
            </div>
          )}
          {!roles && <div className="spinner" style={{ margin: 20 }} />}
          {roles?.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '10px 12px', background: selectedId === r.id ? 'var(--bg-sel)' : 'none',
                border: 'none', borderBottom: '1px solid var(--line)', cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 500 }}>{r.name}</span>
                {r.is_system === 1 && <span className="badge muted" style={{ fontSize: 10 }}>system</span>}
              </div>
              <div className="text-muted" style={{ fontSize: 11 }}>
                {r.permission_codes.length} permissions · {r.user_count} user(s)
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section>
        {!selected && <div className="card">Select a role to view permissions.</div>}
        {selected && (
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0 }}>{selected.name}</h3>
                <div className="text-muted" style={{ fontSize: 13 }}>{selected.description ?? selected.code}</div>
              </div>
              {selected.is_system === 0 && (
                <button className="btn btn-sm btn-ghost" style={{ color: 'var(--err)' }} onClick={() => askDeleteRole(selected)}>
                  Delete role
                </button>
              )}
              {hasChanges && !isSuperAdmin && (
                <button className="btn" onClick={saveRole}><CheckIcon /> Save changes</button>
              )}
            </div>

            {isSuperAdmin && (
              <div className="banner" style={{ background: '#fff8ea', padding: 12, borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
                <strong>SUPER_ADMIN</strong> has all permissions by design and cannot be edited.
              </div>
            )}

            <div style={{ display: 'grid', gap: 20 }}>
              {Object.entries(byModule).map(([mod, list]) => {
                const codes = list.map((p) => p.code);
                const allOn = codes.every((c) => dirty.has(c));
                const someOn = codes.some((c) => dirty.has(c));
                return (
                  <div key={mod}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: isSuperAdmin ? 'not-allowed' : 'pointer' }}>
                        <input
                          type="checkbox"
                          disabled={isSuperAdmin}
                          checked={allOn}
                          ref={(el) => { if (el) el.indeterminate = someOn && !allOn; }}
                          onChange={() => toggleModule(codes)}
                        />
                        <strong style={{ textTransform: 'capitalize' }}>{mod}</strong>
                      </label>
                      <span className="text-muted" style={{ fontSize: 12 }}>
                        {codes.filter((c) => dirty.has(c)).length}/{codes.length}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 6, paddingLeft: 24 }}>
                      {list.map((p) => (
                        <label key={p.code} style={{ display: 'flex', gap: 8, alignItems: 'start', cursor: isSuperAdmin ? 'not-allowed' : 'pointer', padding: 4 }}>
                          <input
                            type="checkbox"
                            disabled={isSuperAdmin}
                            checked={dirty.has(p.code)}
                            onChange={() => togglePerm(p.code)}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13 }}>
                              <span className="text-mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{p.code}</span>
                              {p.sensitive && <span className="badge warn" style={{ fontSize: 10, marginLeft: 6 }}>sensitive</span>}
                            </div>
                            <div className="text-muted" style={{ fontSize: 12 }}>{p.description}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirm.open} title={confirm.title} message={confirm.msg}
        danger confirmLabel="Delete"
        onConfirm={confirm.onYes}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
      />
    </div>
  );
}

/* ============================ AUDIT TAB =============================== */

function AuditTab() {
  const [items, setItems] = useState<AuditEntry[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const LIMIT = 50;

  useEffect(() => {
    setItems(null);
    api.listAuditLogs(LIMIT, offset).then((r) => {
      setItems(r.items);
      setTotal(r.total);
    }).catch(() => setItems([]));
  }, [offset]);

  return (
    <>
      <div className="table-wrap">
        {!items && <div className="spinner" />}
        {items && (
          <table className="data">
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>IP</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td className="text-muted" style={{ fontSize: 12 }}>
                    {new Date(a.created_at).toLocaleString()}
                  </td>
                  <td>{a.actor_name ?? <span className="text-muted">—</span>}</td>
                  <td className="text-mono" style={{ fontSize: 12 }}>{a.action}</td>
                  <td>
                    {a.entity_type ? (
                      <>
                        <span className="text-muted">{a.entity_type}</span>
                        <span className="text-mono" style={{ fontSize: 11, marginLeft: 4 }}>{a.entity_id?.slice(0, 8)}</span>
                      </>
                    ) : '—'}
                  </td>
                  <td className="text-mono text-muted" style={{ fontSize: 11 }}>{a.ip_address ?? '—'}</td>
                  <td style={{ fontSize: 11 }}>
                    <AuditDetails before={a.before_json} after={a.after_json} />
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} className="empty"><h3>No audit entries yet</h3></td></tr>}
            </tbody>
          </table>
        )}
      </div>
      <div className="pager" style={{ display: 'flex', gap: 8, justifyContent: 'center', padding: 12 }}>
        <button className="btn btn-sm btn-ghost" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - LIMIT))}>
          Previous
        </button>
        <span className="text-muted" style={{ alignSelf: 'center', fontSize: 12 }}>
          {offset + 1}–{Math.min(offset + LIMIT, total)} of {total}
        </span>
        <button className="btn btn-sm btn-ghost" disabled={offset + LIMIT >= total} onClick={() => setOffset(offset + LIMIT)}>
          Next
        </button>
      </div>
    </>
  );
}

function AuditDetails({ before, after }: { before: string | null; after: string | null }) {
  const [open, setOpen] = useState(false);
  if (!before && !after) return <span className="text-muted">—</span>;
  return (
    <>
      <button className="btn btn-sm btn-ghost" onClick={() => setOpen((o) => !o)} style={{ fontSize: 11 }}>
        {open ? 'Hide' : 'Show'}
      </button>
      {open && (
        <div style={{ marginTop: 6, display: 'grid', gap: 4 }}>
          {before && <pre style={{ background: '#fdf6f0', padding: 6, fontSize: 10, margin: 0, borderRadius: 4, maxWidth: 360, overflow: 'auto' }}>{safeFormat(before)}</pre>}
          {after && <pre style={{ background: '#f0f8f0', padding: 6, fontSize: 10, margin: 0, borderRadius: 4, maxWidth: 360, overflow: 'auto' }}>{safeFormat(after)}</pre>}
        </div>
      )}
    </>
  );
}

function safeFormat(raw: string): string {
  try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; }
}
