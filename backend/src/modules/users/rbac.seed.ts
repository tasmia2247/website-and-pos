import { db } from '../../database/db.js';
import { nanoid } from 'nanoid';
import { PERMISSIONS, ROLE_DEFAULTS } from './permissions.js';

/**
 * Idempotent: ensures every permission in the catalogue exists, then
 * ensures system roles have their default grants. Safe to run at boot.
 */
export function seedPermissions(): void {
  db.transaction(() => {
    // Ensure every permission code exists
    for (const p of PERMISSIONS) {
      const existing = db.get(`SELECT id FROM permissions WHERE code = ?`, [p.code]);
      if (!existing) {
        db.run(
          `INSERT INTO permissions (id, code, module, action, description, sensitive) VALUES (?,?,?,?,?,?)`,
          [nanoid(12), p.code, p.module, p.action, p.description, p.sensitive ? 1 : 0]
        );
      } else {
        db.run(
          `UPDATE permissions SET module = ?, action = ?, description = ?, sensitive = ? WHERE code = ?`,
          [p.module, p.action, p.description, p.sensitive ? 1 : 0, p.code]
        );
      }
    }

    // Grant defaults to system roles
    for (const [roleCode, codes] of Object.entries(ROLE_DEFAULTS)) {
      const role = db.get<{ id: string }>(`SELECT id FROM roles WHERE code = ?`, [roleCode]);
      if (!role) continue;
      const list = codes === 'ALL' ? PERMISSIONS.map((p) => p.code) : codes;
      for (const code of list) {
        const perm = db.get<{ id: string }>(`SELECT id FROM permissions WHERE code = ?`, [code]);
        if (!perm) continue;
        const already = db.get(
          `SELECT role_id FROM role_permissions WHERE role_id = ? AND permission_id = ?`,
          [role.id, perm.id]
        );
        if (!already) {
          db.run(
            `INSERT INTO role_permissions (role_id, permission_id, granted_by, granted_at) VALUES (?,?,?,?)`,
            [role.id, perm.id, 'system', Date.now()]
          );
        }
      }
    }
  });
}
