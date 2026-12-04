import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../config/database.ts';
import {
  AuditLogEntry,
  BillingCycle,
  buildDefaultEntitlements,
  ENTITLEMENT_DEFINITIONS,
  ENTITLEMENT_KEYS,
  EntitlementKey,
  FacilityEntitlements,
  FacilityRecord,
  FacilityStatus,
  PLAN_DEFINITIONS,
  PlanTierId,
} from '../constants/plans.ts';
import { toAuditLogEntry, toFacilityRecord } from '../models/facility.model.ts';
import { AuditRepository } from '../repositories/audit.repository.ts';
import { FacilityRepository } from '../repositories/facility.repository.ts';
import type { AuthenticatedUser } from '../types/express.d.ts';
import { BusinessRuleError, FieldError, NotFoundError } from '../utils/errors.ts';

export interface PlatformMetrics {
  totalFacilities: number;
  totalDoctors: number;
  totalBookings: number;
  totalMrr: number;
}

export interface ListFacilitiesInput {
  search?: string;
  planTier?: PlanTierId | 'all';
  status?: FacilityStatus | 'all';
  page: number;
  limit: number;
}

export interface CreateFacilityInput {
  name: string;
  location: string;
  cityCode: string;
  planTier: PlanTierId;
  billingCycle: BillingCycle;
  status: 'active' | 'trial';
  doctorsCount: number;
  staffCount: number;
}

export interface UpdateFacilityPlanInput {
  planTier: PlanTierId;
  billingCycle: BillingCycle;
  status: FacilityStatus;
  doctorQuota: number;
  staffQuota: number;
  monthlyBookingCap: number;
  entitlements: FacilityEntitlements;
}

export function generateUniqueFacilityId(
  cityCode: string,
  existingIds: string[],
): string {
  const cleanCode =
    cityCode
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .slice(0, 3) || 'cli';
  const existingSet = new Set(existingIds);
  let index = existingIds.length + 1;
  let candidate = `fac_${cleanCode}_${String(index).padStart(3, '0')}`;
  while (existingSet.has(candidate)) {
    index += 1;
    candidate = `fac_${cleanCode}_${String(index).padStart(3, '0')}`;
  }
  return candidate;
}

export function calculatePlatformMetrics(
  rows: {
    doctors_count: number;
    monthly_bookings: number;
    plan_tier: PlanTierId;
    billing_cycle: BillingCycle;
  }[],
): PlatformMetrics {
  let totalDoctors = 0;
  let totalBookings = 0;
  let totalMrr = 0;

  for (const row of rows) {
    totalDoctors += row.doctors_count;
    totalBookings += row.monthly_bookings;
    const plan = PLAN_DEFINITIONS[row.plan_tier];
    totalMrr +=
      row.billing_cycle === 'monthly'
        ? plan.monthlyPriceInr
        : Math.round(plan.annualPriceInr / 12);
  }

  return {
    totalFacilities: rows.length,
    totalDoctors,
    totalBookings,
    totalMrr,
  };
}

function createAuditId(): string {
  return `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

export class FacilityService {
  private readonly db: DatabaseSync;
  private readonly facilityRepo: FacilityRepository;
  private readonly auditRepo: AuditRepository;

  constructor(
    db: DatabaseSync,
    facilityRepo: FacilityRepository,
    auditRepo: AuditRepository,
  ) {
    this.db = db;
    this.facilityRepo = facilityRepo;
    this.auditRepo = auditRepo;
  }

  listFacilities(input: ListFacilitiesInput) {
    const offset = (input.page - 1) * input.limit;
    const { rows, total } = this.facilityRepo.findAll({
      search: input.search,
      planTier: input.planTier,
      status: input.status,
      limit: input.limit,
      offset,
    });

    const summaryRows = this.facilityRepo.findAllSummaryRows();
    const metrics = calculatePlatformMetrics(summaryRows);

    return {
      facilities: rows.map(toFacilityRecord),
      metrics,
      pagination: {
        page: input.page,
        limit: input.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / input.limit)),
      },
    };
  }

  getFacilityById(id: string): FacilityRecord {
    const row = this.facilityRepo.findById(id);
    if (!row) {
      throw new NotFoundError(`Facility '${id}' not found`);
    }
    return toFacilityRecord(row);
  }

  createFacility(
    input: CreateFacilityInput,
    actor: AuthenticatedUser,
  ): { facility: FacilityRecord; auditEntry: AuditLogEntry } {
    const plan = PLAN_DEFINITIONS[input.planTier];
    const now = new Date().toISOString();
    const cleanCityCode =
      input.cityCode
        .toLowerCase()
        .replace(/[^a-z]/g, '')
        .slice(0, 3) || 'cli';

    return runInTransaction(this.db, () => {
      const existingIds = this.facilityRepo.listAllIds();
      const id = generateUniqueFacilityId(cleanCityCode, existingIds);

      const createdRow = this.facilityRepo.create({
        id,
        name: input.name,
        location: input.location,
        cityCode: cleanCityCode,
        doctorsCount: input.doctorsCount,
        staffCount: input.staffCount,
        monthlyBookings: 0,
        doctorQuota: Math.max(input.doctorsCount, plan.defaultDoctorQuota),
        staffQuota: Math.max(input.staffCount, plan.defaultStaffQuota),
        monthlyBookingCap: plan.defaultMonthlyBookingCap,
        planTier: input.planTier,
        billingCycle: input.billingCycle,
        status: input.status,
        entitlements: buildDefaultEntitlements(input.planTier),
        timestamp: now,
      });

      const auditRow = this.auditRepo.insert({
        id: createAuditId(),
        facilityId: createdRow.id,
        facilityName: createdRow.name,
        summary: `Provisioned new tenant on ${input.planTier.toUpperCase()} plan`,
        actorId: actor.id,
        actor: actor.name,
        timestamp: now,
      });

      return {
        facility: toFacilityRecord(createdRow),
        auditEntry: toAuditLogEntry(auditRow),
      };
    });
  }

  updateFacilityPlan(
    id: string,
    input: UpdateFacilityPlanInput,
    actor: AuthenticatedUser,
  ): { facility: FacilityRecord; auditEntry: AuditLogEntry } {
    return runInTransaction(this.db, () => {
      const existing = this.facilityRepo.findById(id);
      if (!existing) {
        throw new NotFoundError(`Facility '${id}' not found`);
      }

      const ruleErrors: FieldError[] = [];
      if (input.doctorQuota < existing.doctors_count) {
        ruleErrors.push({
          field: 'doctorQuota',
          message: `Doctor quota (${input.doctorQuota}) cannot be less than active doctors (${existing.doctors_count})`,
        });
      }
      if (input.staffQuota < existing.staff_count) {
        ruleErrors.push({
          field: 'staffQuota',
          message: `Staff quota (${input.staffQuota}) cannot be less than active staff (${existing.staff_count})`,
        });
      }
      if (input.monthlyBookingCap < existing.monthly_bookings) {
        ruleErrors.push({
          field: 'monthlyBookingCap',
          message: `Monthly booking cap (${input.monthlyBookingCap}) cannot be less than current monthly bookings (${existing.monthly_bookings})`,
        });
      }

      if (ruleErrors.length > 0) {
        throw new BusinessRuleError(
          'Quota cannot be reduced below current facility usage',
          ruleErrors,
        );
      }

      const now = new Date().toISOString();
      const updatedRow = this.facilityRepo.updatePlanAndEntitlements(id, {
        planTier: input.planTier,
        billingCycle: input.billingCycle,
        status: input.status,
        doctorQuota: input.doctorQuota,
        staffQuota: input.staffQuota,
        monthlyBookingCap: input.monthlyBookingCap,
        entitlements: input.entitlements,
        updatedAt: now,
      })!;

      const planName = PLAN_DEFINITIONS[input.planTier].name;
      const enabledCount = ENTITLEMENT_KEYS.filter(
        (key) => input.entitlements[key],
      ).length;

      const summary =
        input.planTier !== existing.plan_tier
          ? `Updated plan to ${planName} (${enabledCount}/4 entitlements active)`
          : `Saved ${planName} entitlements (${enabledCount > 0 ? `${enabledCount} enabled` : 'none enabled'})`;

      const auditRow = this.auditRepo.insert({
        id: createAuditId(),
        facilityId: updatedRow.id,
        facilityName: updatedRow.name,
        summary,
        actorId: actor.id,
        actor: actor.name,
        timestamp: now,
      });

      return {
        facility: toFacilityRecord(updatedRow),
        auditEntry: toAuditLogEntry(auditRow),
      };
    });
  }

  toggleEntitlement(
    id: string,
    key: EntitlementKey,
    explicitEnabled: boolean | undefined,
    actor: AuthenticatedUser,
  ): { facility: FacilityRecord; auditEntry: AuditLogEntry } {
    return runInTransaction(this.db, () => {
      const existing = this.facilityRepo.findById(id);
      if (!existing) {
        throw new NotFoundError(`Facility '${id}' not found`);
      }

      const record = toFacilityRecord(existing);
      const nextValue =
        typeof explicitEnabled === 'boolean'
          ? explicitEnabled
          : !record.entitlements[key];

      const now = new Date().toISOString();
      const updatedRow = this.facilityRepo.updateSingleEntitlement(
        id,
        key,
        nextValue,
        now,
      )!;

      const entitlementTitle =
        ENTITLEMENT_DEFINITIONS.find((def) => def.key === key)?.title ?? key;

      const auditRow = this.auditRepo.insert({
        id: createAuditId(),
        facilityId: updatedRow.id,
        facilityName: updatedRow.name,
        summary: `${nextValue ? 'Enabled' : 'Disabled'} ${entitlementTitle}`,
        actorId: actor.id,
        actor: actor.name,
        timestamp: now,
      });

      return {
        facility: toFacilityRecord(updatedRow),
        auditEntry: toAuditLogEntry(auditRow),
      };
    });
  }
}
