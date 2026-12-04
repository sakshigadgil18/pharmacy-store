import { RequestHandler, Router } from 'express';
import { FacilityController } from '../controllers/facility.controller.ts';
import { authorize } from '../middlewares/auth.ts';
import {
  validateCreateFacility,
  validateFacilityIdParam,
  validateListFacilitiesQuery,
  validateToggleEntitlement,
  validateUpdateFacilityPlan,
} from '../validators/facility.validator.ts';

export function createFacilityRouter(
  controller: FacilityController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/',
    authorize(['platform_admin', 'viewer']),
    validateListFacilitiesQuery,
    controller.list,
  );

  router.get(
    '/:id',
    authorize(['platform_admin', 'viewer']),
    validateFacilityIdParam,
    controller.getById,
  );

  router.post(
    '/',
    authorize(['platform_admin']),
    validateCreateFacility,
    controller.create,
  );

  router.put(
    '/:id/plan',
    authorize(['platform_admin']),
    validateFacilityIdParam,
    validateUpdateFacilityPlan,
    controller.updatePlan,
  );

  router.patch(
    '/:id/entitlements/:key',
    authorize(['platform_admin']),
    validateFacilityIdParam,
    validateToggleEntitlement,
    controller.toggleEntitlement,
  );

  return router;
}
