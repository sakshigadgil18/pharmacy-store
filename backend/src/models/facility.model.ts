import {
  AuditLogEntry,
  BillingCycle,
  FacilityRecord,
  FacilityStatus,
  PlanTierId,
} from '../constants/plans.ts';

export interface FacilityRow {
  id: string;
  name: string;
  location: string;
  city_code: string;
  doctors_count: number;
  staff_count: number;
  monthly_bookings: number;
  doctor_quota: number;
  staff_quota: number;
  monthly_booking_cap: number;
  plan_tier: PlanTierId;
  billing_cycle: BillingCycle;
  status: FacilityStatus;
  ent_sms_reminders: number;
  ent_signed_rx_pdf: number;
  ent_whatsapp_alerts: number;
  ent_multi_branch_isolation: number;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRow {
  id: string;
  facility_id: string;
  facility_name: string;
  summary: string;
  actor_id: string | null;
  actor: string;
  timestamp: string;
}

export function toFacilityRecord(row: FacilityRow): FacilityRecord {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    cityCode: row.city_code,
    doctorsCount: row.doctors_count,
    staffCount: row.staff_count,
    monthlyBookings: row.monthly_bookings,
    doctorQuota: row.doctor_quota,
    staffQuota: row.staff_quota,
    monthlyBookingCap: row.monthly_booking_cap,
    planTier: row.plan_tier,
    billingCycle: row.billing_cycle,
    status: row.status,
    entitlements: {
      smsReminders: row.ent_sms_reminders === 1,
      signedRxPdf: row.ent_signed_rx_pdf === 1,
      whatsappAlerts: row.ent_whatsapp_alerts === 1,
      multiBranchIsolation: row.ent_multi_branch_isolation === 1,
    },
    updatedAt: row.updated_at,
  };
}

export function toAuditLogEntry(row: AuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    facilityId: row.facility_id,
    facilityName: row.facility_name,
    summary: row.summary,
    actor: row.actor,
    timestamp: row.timestamp,
  };
}
