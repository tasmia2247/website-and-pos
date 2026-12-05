import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import { db } from '../../database/db.js';
import { HttpError } from '../../common/response.js';
import { PERMISSIONS } from './permissions.js';
import { audit } from './audit.js';

type Row = Record<string, unknown>;

export interface UserInput {
  name: string;
  email?: string | null;
  mobile?: string | null;
  password?: string;
  status?: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  role_ids?: string[];
}

export function listUsers(opts: { q?: string } = {}) {
  const where: string[] = ['1=1'];
  const params: (string | number)[] = [];
  if (opts.q) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR u.mobile LIKE ?)');
    params.push(`%${opts.q}%`, `%${opts.q}%`, `%${opts.q}%`);
  }
  const users = db.all<Row>(
    `SELECT u.id, u.name, u.email, u.mobile, u.status, u.last_login_at, u.created_at
     FROM users u WHERE ${where.join(' AND ')}
     ORDER BY u.name ASC`,
    params
  );
  // attach role list for each (simple N+1 is fine for a staff user count)
  for (const u of users) {
    (u as Row & { roles: Row[] }).roles = db.all<Row>(
      `SELECT r.id, r.code, r.name FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = ?`,
      [u.id as string]
    );
  }
  return { items: users, total: users.length };
}

export function getUser(id: string) {
  const user = db.get<Row>(
    `SELECT id, name, email, mobile, status, last_login_at, created_at FROM users WHERE id = ?`,
    [id]
  );
  if (!user) throw new HttpError(404, 'User not found');
  const roles = db.all<Row>(
    `SELECT r.id, r.code, r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ?`,
    [id]
  );
  return { ...user, roles };
}

export function createUser(input: UserInput, actorId: string) {
  if (!input.name || input.name.trim().length < 2) {
    throw new HttpError(422, 'Name is required');
  }
  if (!input.email && !input.mobile) {
    throw new HttpError(422, 'Either email or mobile is required');
  }
  if (!input.password || input.password.length < 6) {
    throw new HttpError(422, 'Password is required (min 6 chars)');
  }
  // uniqueness
  if (input.email) {
    const dup = db.get(`SELECT id FROM users WHERE email = ?`, [input.email]);
    if (dup) throw new HttpError(409, 'Email already registered');
  }
  if (input.mobile) {
    const dup = db.get(`SELECT id FROM users WHERE mobile = ?`, [input.mobile]);
    if (dup) throw new HttpError(409, 'Mobile already registered');
  }

  const id = nanoid(12);
  const hash = bcrypt.hashSync(input.password, 10);

  return db.transaction(() => {
    db.run(
      `INSERT INTO users (id, name, email, mobile, password_hash, status) VALUES (?,?,?,?,?,?)`,
      [id, input.name.trim(), input.email ?? null, input.mobile ?? null, hash, input.status ?? 'ACTIVE']
    );
    if (input.role_ids?.length) {
      for (const rid of input.role_ids) {
        db.run(`INSERT INTO user_roles (user_id, role_id) VALUES (?,?)`, [id, rid]);
      }
    }
    audit(actorId, 'user.create', 'user', id, null, {
      name: input.name, email: input.email, mobile: input.mobile,
      status: input.status ?? 'ACTIVE', role_ids: input.role_ids ?? [],
    });
    return getUser(id);
  });
}

export function updateUser(id: string, input: Partial<UserInput>, actorId: string) {
  const existing = db.get<{ id: string; name: string; email: string | null; mobile: string | null; status: string }>(
    `SELECT id, name, email, mobile, status FROM users WHERE id = ?`,
    [id]
  );
  if (!existing) throw new HttpError(404, 'User not found');

  const fields: string[] = [];
  const params: (string | number | null)[] = [];
  if (input.name !== undefined) { fields.push('name = ?'); params.push(input.name.trim()); }
  if (input.email !== undefined) {
    if (input.email) {
      const dup = db.get(`SELECT id FROM users WHERE email = ? AND id <> ?`, [input.email, id]);
      if (dup) throw new HttpError(409, 'Email already registered');
    }
    fields.push('email = ?'); params.push(input.email);
  }
  if (input.mobile !== undefined) {
    if (input.mobile) {
      const dup = db.get(`SELECT id FROM users WHERE mobile = ? AND id <> ?`, [input.mobile, id]);
      if (dup) throw new HttpError(409, 'Mobile already registered');
    }
    fields.push('mobile = ?'); params.push(input.mobile);
  }
  if (input.status !== undefined) { fields.push('status = ?'); params.push(input.status); }
  if (input.password) {
    if (input.password.length < 6) throw new HttpError(422, 'Password too short');
    fields.push('password_hash = ?'); params.push(bcrypt.hashSync(input.password, 10));
  }

  return db.transaction(() => {
    if (fields.length > 0) {
      fields.push('updated_at = ?'); params.push(Date.now());
      params.push(id);
      db.run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
    }
    if (input.role_ids !== undefined) {
      db.run(`DELETE FROM user_roles WHERE user_id = ?`, [id]);
      for (const rid of input.role_ids) {
        db.run(`INSERT INTO user_roles (user_id, role_id) VALUES (?,?)`, [id, rid]);
      }
    }
    audit(actorId, 'user.update', 'user', id,
      { name: existing.name, email: existing.email, mobile: existing.mobile, status: existing.status },
      input
    );
    return getUser(id);
  });
}

export function deactivateUser(id: string, actorId: string) {
  if (id === actorId) throw new HttpError(422, 'You cannot deactivate your own account');
  const user = db.get<{ status: string }>(`SELECT status FROM users WHERE id = ?`, [id]);
  if (!user) throw new HttpError(404, 'User not found');
  db.run(`UPDATE users SET status='DEACTIVATED', updated_at = ? WHERE id = ?`, [Date.now(), id]);
  audit(actorId, 'user.deactivate', 'user', id, { status: user.status }, { status: 'DEACTIVATED' });
  return { id, status: 'DEACTIVATED' };
}

// ===== Roles =====
export function listRoles() {
  const roles = db.all<Row>(`SELECT id, code, name, description, is_system FROM roles ORDER BY is_system DESC, name ASC`);
  for (const r of roles) {
    const perms = db.all<{ code: string }>(
      `SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
      [r.id as string]
    );
    const userCount = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM user_roles WHERE role_id = ?`, [r.id as string]);
    (r as Row & { permission_codes: string[]; user_count: number }).permission_codes = perms.map((p) => p.code);
    (r as Row & { user_count: number }).user_count = userCount?.c ?? 0;
  }
  return roles;
}

export function listPermissions() {
  return PERMISSIONS;
}

export function createRole(input: { code: string; name: string; description?: string; permission_codes?: string[] }, actorId: string) {
  if (!input.code || !input.name) throw new HttpError(422, 'code and name are required');
  if (db.get(`SELECT id FROM roles WHERE code = ?`, [input.code])) throw new HttpError(409, 'Role code already exists');
  const id = nanoid(12);
  return db.transaction(() => {
    db.run(
      `INSERT INTO roles (id, code, name, description, is_system) VALUES (?,?,?,?,0)`,
      [id, input.code, input.name, input.description ?? null]
    );
    if (input.permission_codes?.length) {
      assignPermissionsToRole(id, input.permission_codes, actorId);
    }
    audit(actorId, 'role.create', 'role', id, null, input);
    return { id };
  });
}

export function updateRolePermissions(roleId: string, permissionCodes: string[], actorId: string) {
  const role = db.get<{ id: string; code: string; is_system: number }>(
    `SELECT id, code, is_system FROM roles WHERE id = ?`, [roleId]
  );
  if (!role) throw new HttpError(404, 'Role not found');
  // Super Admin role is immutable
  if (role.code === 'SUPER_ADMIN') {
    throw new HttpError(422, 'SUPER_ADMIN permissions cannot be changed');
  }
  const before = db.all<{ code: string }>(
    `SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
    [roleId]
  ).map((p) => p.code);

  return db.transaction(() => {
    db.run(`DELETE FROM role_permissions WHERE role_id = ?`, [roleId]);
    assignPermissionsToRole(roleId, permissionCodes, actorId);
    audit(actorId, 'role.permissions_change', 'role', roleId, { permissions: before }, { permissions: permissionCodes });
    return { id: roleId, permission_codes: permissionCodes };
  });
}

function assignPermissionsToRole(roleId: string, codes: string[], actorId: string) {
  for (const code of codes) {
    const p = db.get<{ id: string }>(`SELECT id FROM permissions WHERE code = ?`, [code]);
    if (!p) continue;
    db.run(
      `INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted_by, granted_at) VALUES (?,?,?,?)`,
      [roleId, p.id, actorId, Date.now()]
    );
  }
}

export function deleteRole(id: string, actorId: string) {
  const role = db.get<{ code: string; is_system: number }>(
    `SELECT code, is_system FROM roles WHERE id = ?`, [id]
  );
  if (!role) throw new HttpError(404, 'Role not found');
  if (role.is_system) throw new HttpError(422, 'System roles cannot be deleted');
  const assigned = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM user_roles WHERE role_id = ?`, [id]);
  if (assigned && assigned.c > 0) {
    throw new HttpError(409, 'Role is assigned to users. Reassign them first.');
  }
  db.run(`DELETE FROM roles WHERE id = ?`, [id]);
  audit(actorId, 'role.delete', 'role', id, { code: role.code }, null);
  return { id, deleted: true };
}

// ===== Permission check =====
export function userPermissions(userId: string): string[] {
  return db.all<{ code: string }>(
    `SELECT DISTINCT p.code
     FROM user_roles ur
     JOIN role_permissions rp ON rp.role_id = ur.role_id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE ur.user_id = ?`,
    [userId]
  ).map((r) => r.code);
}

export function userHasPermission(userId: string, code: string): boolean {
  // SUPER_ADMIN always wins
  const isSuper = db.get(
    `SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND r.code = 'SUPER_ADMIN'`,
    [userId]
  );
  if (isSuper) return true;
  const row = db.get(
    `SELECT 1 FROM user_roles ur
     JOIN role_permissions rp ON rp.role_id = ur.role_id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE ur.user_id = ? AND p.code = ?
     LIMIT 1`,
    [userId, code]
  );
  return !!row;
}

// ===== Audit log viewer =====
export function listAuditLogs(opts: { limit?: number; offset?: number } = {}) {
  const { limit = 50, offset = 0 } = opts;
  const items = db.all<Row>(
    `SELECT a.*, u.name AS actor_name FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_user_id
     ORDER BY a.created_at DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  const total = db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM audit_logs`)?.c ?? 0;
  return { items, total };
}
