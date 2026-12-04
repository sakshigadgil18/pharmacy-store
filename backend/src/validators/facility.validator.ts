import { NextFunction, Request, Response } from 'express';
import {
  BILLING_CYCLES,
  ENTITLEMENT_KEYS,
  EntitlementKey,
  FACILITY_STATUSES,
  PLAN_TIERS,
} from '../constants/plans.ts';
import { FieldError, ValidationError } from '../utils/errors.ts';

const FACILITY_ID_REGEX = /^fac_[a-z0-9_]{2,40}$/;
const CITY_CODE_REGEX = /^[a-zA-Z]{2,3}$/;

function parsePositiveInt(
  raw: unknown,
  fallback: number,
  min: number,
  max: number,
  field: string,
  errors: FieldError[],
): number {
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    errors.push({
      field,
      message: `${field} must be an integer between ${min} and ${max}`,
    });
    return fallback;
  }
  return parsed;
}

export function validateFacilityIdParam(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const id = req.params.id;
  if (!id || !FACILITY_ID_REGEX.test(id)) {
    next(
      new ValidationError('Invalid facility ID format', [
        { field: 'id', message: 'Facility ID must match fac_<region>_<id>' },
      ]),
    );
    return;
  }
  next();
}

export function validateListFacilitiesQuery(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const errors: FieldError[] = [];
  const search =
    typeof req.query.search === 'string' ? req.query.search.trim() : '';

  if (search.length > 100) {
    errors.push({
      field: 'search',
      message: 'Search query cannot exceed 100 characters',
    });
  }

  const planTier =
    typeof req.query.planTier === 'string' ? req.query.planTier : 'all';
  if (planTier !== 'all' && !PLAN_TIERS.includes(planTier as never)) {
    errors.push({
      field: 'planTier',
      message: `planTier must be one of: all, ${PLAN_TIERS.join(', ')}`,
    });
  }

  const status =
    typeof req.query.status === 'string' ? req.query.status : 'all';
  if (status !== 'all' && !FACILITY_STATUSES.includes(status as never)) {
    errors.push({
      field: 'status',
      message: `status must be one of: all, ${FACILITY_STATUSES.join(', ')}`,
    });
  }

  const page = parsePositiveInt(req.query.page, 1, 1, 10000, 'page', errors);
  const limit = parsePositiveInt(req.query.limit, 50, 1, 100, 'limit', errors);

  if (errors.length > 0) {
    next(new ValidationError('Invalid query parameters', errors));
    return;
  }

  res.locals.validatedQuery = { search, planTier, status, page, limit };
  next();
}

export function validateCreateFacility(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const body = req.body as Record<string, unknown> | undefined;
  const errors: FieldError[] = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    next(new ValidationError('Request body must be a JSON object'));
    return;
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const cityCode = typeof body.cityCode === 'string' ? body.cityCode.trim() : '';

  if (name.length < 2 || name.length > 120) {
    errors.push({
      field: 'name',
      message: 'Facility name must be between 2 and 120 characters',
    });
  }

  if (location.length < 2 || location.length > 120) {
    errors.push({
      field: 'location',
      message: 'Location must be between 2 and 120 characters',
    });
  }

  if (!CITY_CODE_REGEX.test(cityCode)) {
    errors.push({
      field: 'cityCode',
      message: 'cityCode must be 2 to 3 alphabetical letters',
    });
  }

  if (!PLAN_TIERS.includes(body.planTier as never)) {
    errors.push({
      field: 'planTier',
      message: `planTier must be one of: ${PLAN_TIERS.join(', ')}`,
    });
  }

  if (!BILLING_CYCLES.includes(body.billingCycle as never)) {
    errors.push({
      field: 'billingCycle',
      message: `billingCycle must be one of: ${BILLING_CYCLES.join(', ')}`,
    });
  }

  if (body.status !== 'active' && body.status !== 'trial') {
    errors.push({
      field: 'status',
      message: 'Initial status must be active or trial',
    });
  }

  const doctorsCount = Number(body.doctorsCount);
  if (!Number.isInteger(doctorsCount) || doctorsCount < 1 || doctorsCount > 200) {
    errors.push({
      field: 'doctorsCount',
      message: 'doctorsCount must be an integer between 1 and 200',
    });
  }

  const staffCount = Number(body.staffCount);
  if (!Number.isInteger(staffCount) || staffCount < 1 || staffCount > 200) {
    errors.push({
      field: 'staffCount',
      message: 'staffCount must be an integer between 1 and 200',
    });
  }

  if (errors.length > 0) {
    next(new ValidationError('Validation failed', errors));
    return;
  }

  req.body = {
    name,
    location,
    cityCode: cityCode.toLowerCase(),
    planTier: body.planTier,
    billingCycle: body.billingCycle,
    status: body.status,
    doctorsCount,
    staffCount,
  };
  next();
}

export function validateUpdateFacilityPlan(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const body = req.body as Record<string, unknown> | undefined;
  const errors: FieldError[] = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    next(new ValidationError('Request body must be a JSON object'));
    return;
  }

  if (!PLAN_TIERS.includes(body.planTier as never)) {
    errors.push({
      field: 'planTier',
      message: `planTier must be one of: ${PLAN_TIERS.join(', ')}`,
    });
  }

  if (!BILLING_CYCLES.includes(body.billingCycle as never)) {
    errors.push({
      field: 'billingCycle',
      message: `billingCycle must be one of: ${BILLING_CYCLES.join(', ')}`,
    });
  }

  if (!FACILITY_STATUSES.includes(body.status as never)) {
    errors.push({
      field: 'status',
      message: `status must be one of: ${FACILITY_STATUSES.join(', ')}`,
    });
  }

  const doctorQuota = Number(body.doctorQuota);
  if (!Number.isInteger(doctorQuota) || doctorQuota < 1 || doctorQuota > 500) {
    errors.push({
      field: 'doctorQuota',
      message: 'doctorQuota must be an integer between 1 and 500',
    });
  }

  const staffQuota = Number(body.staffQuota);
  if (!Number.isInteger(staffQuota) || staffQuota < 1 || staffQuota > 500) {
    errors.push({
      field: 'staffQuota',
      message: 'staffQuota must be an integer between 1 and 500',
    });
  }

  const monthlyBookingCap = Number(body.monthlyBookingCap);
  if (
    !Number.isInteger(monthlyBookingCap) ||
    monthlyBookingCap < 100 ||
    monthlyBookingCap > 1000000
  ) {
    errors.push({
      field: 'monthlyBookingCap',
      message: 'monthlyBookingCap must be an integer between 100 and 1000000',
    });
  }

  const entitlements = body.entitlements as Record<string, unknown> | undefined;
  if (!entitlements || typeof entitlements !== 'object' || Array.isArray(entitlements)) {
    errors.push({
      field: 'entitlements',
      message: 'entitlements must be an object of boolean flags',
    });
  } else {
    for (const key of ENTITLEMENT_KEYS) {
      if (typeof entitlements[key] !== 'boolean') {
        errors.push({
          field: `entitlements.${key}`,
          message: `${key} must be a boolean`,
        });
      }
    }
  }

  if (errors.length > 0) {
    next(new ValidationError('Validation failed', errors));
    return;
  }

  req.body = {
    planTier: body.planTier,
    billingCycle: body.billingCycle,
    status: body.status,
    doctorQuota,
    staffQuota,
    monthlyBookingCap,
    entitlements: {
      smsReminders: (entitlements as Record<EntitlementKey, boolean>).smsReminders,
      signedRxPdf: (entitlements as Record<EntitlementKey, boolean>).signedRxPdf,
      whatsappAlerts: (entitlements as Record<EntitlementKey, boolean>).whatsappAlerts,
      multiBranchIsolation: (entitlements as Record<EntitlementKey, boolean>).multiBranchIsolation,
    },
  };
  next();
}

export function validateToggleEntitlement(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const errors: FieldError[] = [];
  const key = req.params.key;

  if (!ENTITLEMENT_KEYS.includes(key as EntitlementKey)) {
    errors.push({
      field: 'key',
      message: `Entitlement key must be one of: ${ENTITLEMENT_KEYS.join(', ')}`,
    });
  }

  const body = req.body as Record<string, unknown> | undefined;
  if (
    body !== undefined &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    body.enabled !== undefined &&
    typeof body.enabled !== 'boolean'
  ) {
    errors.push({
      field: 'enabled',
      message: 'enabled must be a boolean when provided',
    });
  }

  if (errors.length > 0) {
    next(new ValidationError('Validation failed', errors));
    return;
  }

  next();
}

export function validateAuditLogsQuery(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const errors: FieldError[] = [];
  const facilityId =
    typeof req.query.facilityId === 'string' && req.query.facilityId.trim() !== ''
      ? req.query.facilityId.trim()
      : undefined;

  if (facilityId && !FACILITY_ID_REGEX.test(facilityId)) {
    errors.push({
      field: 'facilityId',
      message: 'facilityId must match fac_<region>_<id>',
    });
  }

  const page = parsePositiveInt(req.query.page, 1, 1, 10000, 'page', errors);
  const limit = parsePositiveInt(req.query.limit, 50, 1, 100, 'limit', errors);

  if (errors.length > 0) {
    next(new ValidationError('Invalid query parameters', errors));
    return;
  }

  res.locals.validatedAuditQuery = { facilityId, page, limit };
  next();
}
