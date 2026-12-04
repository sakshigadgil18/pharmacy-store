import { RequestHandler, Router } from 'express';
import { PlansController } from '../controllers/plans.controller.ts';
import { authorize } from '../middlewares/auth.ts';

export function createPlansRouter(
  controller: PlansController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorize(['platform_admin', 'viewer']),
    controller.listPlans,
  );

  return router;
}
