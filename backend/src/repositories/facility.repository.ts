import { DatabaseSync } from 'node:sqlite';
import {
  BillingCycle,
  EntitlementKey,
  FacilityEntitlements,
  FacilityStatus,
  PlanTierId,
} from '../constants/plans.ts';
import { FacilityRow } from '../models/facility.model.ts';

const ENTITLEMENT_COLUMN_MAP: Record<EntitlementKey, string> = {
  smsReminders: 'ent_sms_reminders',
  signedRxPdf: 'ent_signed_rx_pdf',
  whatsappAlerts: 'ent_whatsapp_alerts',
  multiBranchIsolation: 'ent_multi_branch_isolation',
};

export interface ListFacilitiesFilter {
  search?: string;
  planTier?: PlanTierId | 'all';
  status?: FacilityStatus | 'all';
  limit: number;
  offset: number;
}

export interface CreateFacilityData {
  id: string;
  name: string;
  location: string;
  cityCode: string;
  doctorsCount: number;
  staffCount: number;
  monthlyBookings: number;
  doctorQuota: number;
  staffQuota: number;
  monthlyBookingCap: number;
  planTier: PlanTierId;
  billingCycle: BillingCycle;
  status: FacilityStatus;
  entitlements: FacilityEntitlements;
  timestamp: string;
}

export interface UpdateFacilityPlanData {
  planTier: PlanTierId;
  billingCycle: BillingCycle;
  status: FacilityStatus;
  doctorQuota: number;
  staffQuota: number;
  monthlyBookingCap: number;
  entitlements: FacilityEntitlements;
  updatedAt: string;
}

export class FacilityRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  findAll(filter: ListFacilitiesFilter): { rows: FacilityRow[]; total: number } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.planTier && filter.planTier !== 'all') {
      conditions.push('plan_tier = ?');
      params.push(filter.planTier);
    }

    if (filter.status && filter.status !== 'all') {
      conditions.push('status = ?');
      params.push(filter.status);
    }

    if (filter.search) {
      const pattern = `%${filter.search.toLowerCase()}%`;
      conditions.push(
        '(LOWER(name) LIKE ? OR LOWER(location) LIKE ? OR LOWER(id) LIKE ?)',
      );
      params.push(pattern, pattern, pattern);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = this.db
      .prepare(`SELECT COUNT(*) AS total FROM facilities ${whereClause}`)
      .get(...params) as { total: number };

    const rows = this.db
      .prepare(
        `SELECT * FROM facilities ${whereClause}
         ORDER BY updated_at DESC, id ASC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, filter.limit, filter.offset) as unknown as FacilityRow[];

    return { rows, total: countRow.total };
  }

  findAllSummaryRows(): Pick<
    FacilityRow,
    'doctors_count' | 'monthly_bookings' | 'plan_tier' | 'billing_cycle'
  >[] {
    return this.db
      .prepare(
        'SELECT doctors_count, monthly_bookings, plan_tier, billing_cycle FROM facilities',
      )
      .all() as unknown as Pick<
      FacilityRow,
      'doctors_count' | 'monthly_bookings' | 'plan_tier' | 'billing_cycle'
    >[];
  }

  findById(id: string): FacilityRow | undefined {
    return this.db
      .prepare('SELECT * FROM facilities WHERE id = ? LIMIT 1')
      .get(id) as FacilityRow | undefined;
  }

  listAllIds(): string[] {
    const rows = this.db.prepare('SELECT id FROM facilities').all() as {
      id: string;
    }[];
    return rows.map((row) => row.id);
  }

  create(data: CreateFacilityData): FacilityRow {
    this.db
      .prepare(
        `INSERT INTO facilities (
          id, name, location, city_code,
          doctors_count, staff_count, monthly_bookings,
          doctor_quota, staff_quota, monthly_booking_cap,
          plan_tier, billing_cycle, status,
          ent_sms_reminders, ent_signed_rx_pdf, ent_whatsapp_alerts, ent_multi_branch_isolation,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.id,
        data.name,
        data.location,
        data.cityCode,
        data.doctorsCount,
        data.staffCount,
        data.monthlyBookings,
        data.doctorQuota,
        data.staffQuota,
        data.monthlyBookingCap,
        data.planTier,
        data.billingCycle,
        data.status,
        data.entitlements.smsReminders ? 1 : 0,
        data.entitlements.signedRxPdf ? 1 : 0,
        data.entitlements.whatsappAlerts ? 1 : 0,
        data.entitlements.multiBranchIsolation ? 1 : 0,
        data.timestamp,
        data.timestamp,
      );

    return this.findById(data.id)!;
  }

  updatePlanAndEntitlements(
    id: string,
    data: UpdateFacilityPlanData,
  ): FacilityRow | undefined {
    this.db
      .prepare(
        `UPDATE facilities SET
          plan_tier = ?,
          billing_cycle = ?,
          status = ?,
          doctor_quota = ?,
          staff_quota = ?,
          monthly_booking_cap = ?,
          ent_sms_reminders = ?,
          ent_signed_rx_pdf = ?,
          ent_whatsapp_alerts = ?,
          ent_multi_branch_isolation = ?,
          updated_at = ?
        WHERE id = ?`,
      )
      .run(
        data.planTier,
        data.billingCycle,
        data.status,
        data.doctorQuota,
        data.staffQuota,
        data.monthlyBookingCap,
        data.entitlements.smsReminders ? 1 : 0,
        data.entitlements.signedRxPdf ? 1 : 0,
        data.entitlements.whatsappAlerts ? 1 : 0,
        data.entitlements.multiBranchIsolation ? 1 : 0,
        data.updatedAt,
        id,
      );

    return this.findById(id);
  }

  updateSingleEntitlement(
    id: string,
    key: EntitlementKey,
    enabled: boolean,
    updatedAt: string,
  ): FacilityRow | undefined {
    const column = ENTITLEMENT_COLUMN_MAP[key];
    this.db
      .prepare(`UPDATE facilities SET ${column} = ?, updated_at = ? WHERE id = ?`)
      .run(enabled ? 1 : 0, updatedAt, id);

    return this.findById(id);
  }
}
