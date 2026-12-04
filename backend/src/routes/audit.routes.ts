import { RequestHandler, Router } from 'express';
import { AuditController } from '../controllers/audit.controller.ts';
import { authorize } from '../middlewares/auth.ts';
import { validateAuditLogsQuery } from '../validators/facility.validator.ts';

export function createAuditRouter(
  controller: AuditController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorize(['platform_admin', 'viewer']),
    validateAuditLogsQuery,
    controller.list,
  );

  return router;
}
