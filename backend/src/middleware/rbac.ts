import { NextFunction, Request, Response } from 'express';
import { HttpError } from '../common/response.js';
import { userHasPermission, userPermissions } from '../modules/users/users.service.js';

export function requirePermission(...codes: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new HttpError(401, 'Unauthenticated');
    if (req.user.type !== 'staff') throw new HttpError(403, 'Staff account required');
    const ok = codes.some((c) => userHasPermission(req.user!.sub, c));
    if (!ok) throw new HttpError(403, `Missing required permission (${codes.join(' OR ')})`);
    next();
  };
}

export function withUserPermissions() {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.user?.type === 'staff') {
      (req as Request & { permissions?: string[] }).permissions = userPermissions(req.user.sub);
    }
    next();
  };
}
