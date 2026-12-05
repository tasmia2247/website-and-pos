import { nanoid } from 'nanoid';
import { db } from '../../database/db.js';

export function audit(
  actorUserId: string | null,
  action: string,
  entityType: string | null,
  entityId: string | null,
  before: unknown,
  after: unknown,
  ip?: string
): void {
  try {
    const actor = actorUserId
      ? db.get<{ name: string }>(`SELECT name FROM users WHERE id = ?`, [actorUserId])
      : null;
    db.run(
      `INSERT INTO audit_logs (id, actor_user_id, actor_name, action, entity_type, entity_id, before_json, after_json, ip_address)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        nanoid(12),
        actorUserId,
        actor?.name ?? null,
        action,
        entityType,
        entityId,
        before == null ? null : JSON.stringify(before),
        after == null ? null : JSON.stringify(after),
        ip ?? null,
      ]
    );
  } catch (e) {
    // Never let audit failure break the main request — log and continue.
    console.error('audit log write failed:', e);
  }
}
