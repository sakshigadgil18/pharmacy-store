export type PlanTierId = 'starter' | 'pro' | 'enterprise';

export type FacilityStatus = 'active' | 'trial' | 'past_due';

export type BillingCycle = 'monthly' | 'annual';

export type EntitlementKey =
  | 'smsReminders'
  | 'signedRxPdf'
  | 'whatsappAlerts'
  | 'multiBranchIsolation';

export type FacilityEntitlements = Record<EntitlementKey, boolean>;

export interface PlanDefinition {
  id: PlanTierId;
  badgeLabel: string;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  defaultDoctorQuota: number;
  defaultStaffQuota: number;
  defaultMonthlyBookingCap: number;
  includedEntitlements: EntitlementKey[];
}

export interface EntitlementDefinition {
  key: EntitlementKey;
  title: string;
  description: string;
  recommendedPlan: PlanTierId;
}

export interface FacilityRecord {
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
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  facilityId: string;
  facilityName: string;
  summary: string;
  actor: string;
  timestamp: string;
}
