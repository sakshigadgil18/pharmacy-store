import { Request, Response } from 'express';
import { ENTITLEMENT_DEFINITIONS, PLAN_DEFINITIONS } from '../constants/plans.ts';

export class PlansController {
  listPlans = (_req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      data: {
        plans: PLAN_DEFINITIONS,
        entitlements: ENTITLEMENT_DEFINITIONS,
      },
    });
  };
}
