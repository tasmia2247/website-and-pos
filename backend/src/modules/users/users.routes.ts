import { Router } from 'express';
import { z } from 'zod';
import * as svc from './users.service.js';
import { authenticate } from '../../middleware/auth.js';
import { requirePermission } from '../../middleware/rbac.js';
import { validateBody } from '../../middleware/validate.js';
import { ok, created, HttpError } from '../../common/response.js';

const router = Router();
router.use(authenticate());

// --- Who am I? (always available to the signed-in staff user) ---
router.get('/me', (req, res) => {
  if (!req.user) throw new HttpError(401, 'Unauthenticated');
  const me = svc.getUser(req.user.sub);
  const permissions = svc.userPermissions(req.user.sub);
  // SUPER_ADMIN: implicit all
  const isSuper = (me.roles as Array<{ code: string }>).some((r) => r.code === 'SUPER_ADMIN');
  const resolved = isSuper
    ? svc.listPermissions().map((p) => p.code)
    : permissions;
  return ok(res, { user: me, permissions: resolved });
});

// --- Permission catalogue (anyone signed in can view, needed for role matrix UI) ---
router.get('/permissions/catalogue', (_req, res) => ok(res, svc.listPermissions()));

// --- Users CRUD (users.manage required) ---
const userSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().nullable().optional(),
  mobile: z.string().min(6).nullable().optional(),
  password: z.string().min(6).optional(),
  status: z.enum(['INVITED', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED']).optional(),
  role_ids: z.array(z.string()).optional(),
});

router.get('/', requirePermission('users.view', 'users.manage'), (req, res) => {
  const q = (req.query.q as string | undefined) ?? undefined;
  return ok(res, svc.listUsers({ q }));
});

router.get('/:id', requirePermission('users.view', 'users.manage'), (req, res) =>
  ok(res, svc.getUser(req.params.id))
);

router.post(
  '/',
  requirePermission('users.manage'),
  validateBody(userSchema),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return created(res, svc.createUser(req.body, req.user.sub));
  }
);

router.put(
  '/:id',
  requirePermission('users.manage'),
  validateBody(userSchema.partial()),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return ok(res, svc.updateUser(req.params.id, req.body, req.user.sub));
  }
);

router.patch(
  '/:id/deactivate',
  requirePermission('users.manage'),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return ok(res, svc.deactivateUser(req.params.id, req.user.sub));
  }
);

// --- Roles ---
router.get('/roles/list', requirePermission('users.view', 'users.manage', 'users.manage_roles'), (_req, res) =>
  ok(res, svc.listRoles())
);

router.post(
  '/roles',
  requirePermission('users.manage_roles'),
  validateBody(z.object({
    code: z.string().min(2).regex(/^[A-Z_][A-Z0-9_]*$/, 'code must be UPPER_SNAKE'),
    name: z.string().min(2),
    description: z.string().optional(),
    permission_codes: z.array(z.string()).optional(),
  })),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return created(res, svc.createRole(req.body, req.user.sub));
  }
);

router.put(
  '/roles/:id/permissions',
  requirePermission('users.manage_roles'),
  validateBody(z.object({ permission_codes: z.array(z.string()) })),
  (req, res) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    return ok(res, svc.updateRolePermissions(req.params.id, req.body.permission_codes, req.user.sub));
  }
);

router.delete('/roles/:id', requirePermission('users.manage_roles'), (req, res) => {
  if (!req.user) throw new HttpError(401, 'Unauthenticated');
  return ok(res, svc.deleteRole(req.params.id, req.user.sub));
});

// --- Audit logs ---
router.get('/audit/logs', requirePermission('users.manage_roles', 'users.manage'), (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const offset = req.query.offset ? Number(req.query.offset) : 0;
  return ok(res, svc.listAuditLogs({ limit, offset }));
});

export default router;
