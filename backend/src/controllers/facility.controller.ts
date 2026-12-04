import { Request, Response } from 'express';
import { EntitlementKey } from '../constants/plans.ts';
import {
  CreateFacilityInput,
  FacilityService,
  ListFacilitiesInput,
  UpdateFacilityPlanInput,
} from '../services/facility.service.ts';

export class FacilityController {
  private readonly facilityService: FacilityService;

  constructor(facilityService: FacilityService) {
    this.facilityService = facilityService;
  }

  list = (_req: Request, res: Response): void => {
    const query = res.locals.validatedQuery as ListFacilitiesInput;
    const data = this.facilityService.listFacilities(query);
    res.status(200).json({
      success: true,
      data,
    });
  };

  getById = (req: Request, res: Response): void => {
    const facility = this.facilityService.getFacilityById(req.params.id);
    res.status(200).json({
      success: true,
      data: { facility },
    });
  };

  create = (req: Request, res: Response): void => {
    const input = req.body as CreateFacilityInput;
    const result = this.facilityService.createFacility(input, req.user!);
    res.status(201).json({
      success: true,
      data: result,
    });
  };

  updatePlan = (req: Request, res: Response): void => {
    const input = req.body as UpdateFacilityPlanInput;
    const result = this.facilityService.updateFacilityPlan(
      req.params.id,
      input,
      req.user!,
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  };

  toggleEntitlement = (req: Request, res: Response): void => {
    const key = req.params.key as EntitlementKey;
    const body = req.body as { enabled?: boolean } | undefined;
    const result = this.facilityService.toggleEntitlement(
      req.params.id,
      key,
      body?.enabled,
      req.user!,
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  };
}
