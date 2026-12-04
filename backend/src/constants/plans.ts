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

export const ENTITLEMENT_KEYS: EntitlementKey[] = [
  'smsReminders',
  'signedRxPdf',
  'whatsappAlerts',
  'multiBranchIsolation',
];

export const PLAN_TIERS: PlanTierId[] = ['starter', 'pro', 'enterprise'];
export const BILLING_CYCLES: BillingCycle[] = ['monthly', 'annual'];
export const FACILITY_STATUSES: FacilityStatus[] = ['active', 'trial', 'past_due'];

export const PLAN_DEFINITIONS: Record<PlanTierId, PlanDefinition> = {
  starter: {
    id: 'starter',
    badgeLabel: 'STARTER CLINIC',
    name: 'Starter Clinic',
    tagline: 'Single-practice OPD workflows',
    monthlyPriceInr: 4999,
    annualPriceInr: 49990,
    defaultDoctorQuota: 5,
    defaultStaffQuota: 5,
    defaultMonthlyBookingCap: 1000,
    includedEntitlements: ['smsReminders'],
  },
  pro: {
    id: 'pro',
    badgeLabel: 'PRO CLINIC',
    name: 'Pro Clinic',
    tagline: 'Multi-doctor clinics & signed Rx',
    monthlyPriceInr: 14999,
    annualPriceInr: 149990,
    defaultDoctorQuota: 20,
    defaultStaffQuota: 15,
    defaultMonthlyBookingCap: 3500,
    includedEntitlements: ['smsReminders', 'signedRxPdf'],
  },
  enterprise: {
    id: 'enterprise',
    badgeLabel: 'ENTERPRISE GROUP',
    name: 'Enterprise Group',
    tagline: 'Hospital networks & sub-tenants',
    monthlyPriceInr: 39999,
    annualPriceInr: 399990,
    defaultDoctorQuota: 60,
    defaultStaffQuota: 45,
    defaultMonthlyBookingCap: 15000,
    includedEntitlements: [
      'smsReminders',
      'signedRxPdf',
      'whatsappAlerts',
      'multiBranchIsolation',
    ],
  },
};

export const ENTITLEMENT_DEFINITIONS: EntitlementDefinition[] = [
  {
    key: 'smsReminders',
    title: 'Automated SMS Appointment Reminders',
    description: 'Dispatch T-24h and T-2h patient reminders via regional SMS gateway',
    recommendedPlan: 'starter',
  },
  {
    key: 'signedRxPdf',
    title: 'Signed Prescription (Rx) PDF Generation',
    description: 'Generate auditable, digitally signed clinical Rx PDFs',
    recommendedPlan: 'pro',
  },
  {
    key: 'whatsappAlerts',
    title: 'WhatsApp Clinical Alerts',
    description: 'Enterprise-tier WhatsApp Business API notifications',
    recommendedPlan: 'enterprise',
  },
  {
    key: 'multiBranchIsolation',
    title: 'Multi-Branch Schema Isolation',
    description: 'Enable sub-tenant branch routing under a single hospital group',
    recommendedPlan: 'enterprise',
  },
];

export function buildDefaultEntitlements(tier: PlanTierId): FacilityEntitlements {
  const included = PLAN_DEFINITIONS[tier].includedEntitlements;
  return {
    smsReminders: included.includes('smsReminders'),
    signedRxPdf: included.includes('signedRxPdf'),
    whatsappAlerts: included.includes('whatsappAlerts'),
    multiBranchIsolation: included.includes('multiBranchIsolation'),
  };
}

export const SEED_FACILITIES: FacilityRecord[] = [
  {
    id: 'fac_nag_004',
    name: 'Orange City Care Clinic',
    location: 'Ramdaspeth, Nagpur',
    cityCode: 'nag',
    doctorsCount: 12,
    staffCount: 6,
    monthlyBookings: 1420,
    doctorQuota: 20,
    staffQuota: 15,
    monthlyBookingCap: 3500,
    planTier: 'pro',
    billingCycle: 'monthly',
    status: 'active',
    entitlements: {
      smsReminders: true,
      signedRxPdf: true,
      whatsappAlerts: false,
      multiBranchIsolation: false,
    },
    updatedAt: '2026-12-01T14:20:00Z',
  },
  {
    id: 'fac_nag_001',
    name: 'Vidarbha Heart & Vascular Institute',
    location: 'Dhantoli, Nagpur',
    cityCode: 'nag',
    doctorsCount: 34,
    staffCount: 22,
    monthlyBookings: 4890,
    doctorQuota: 60,
    staffQuota: 45,
    monthlyBookingCap: 15000,
    planTier: 'enterprise',
    billingCycle: 'annual',
    status: 'active',
    entitlements: {
      smsReminders: true,
      signedRxPdf: true,
      whatsappAlerts: true,
      multiBranchIsolation: true,
    },
    updatedAt: '2026-11-28T09:45:00Z',
  },
  {
    id: 'fac_pun_012',
    name: 'Sahyadri Multispeciality Clinic',
    location: 'Deccan Gymkhana, Pune',
    cityCode: 'pun',
    doctorsCount: 18,
    staffCount: 11,
    monthlyBookings: 2140,
    doctorQuota: 20,
    staffQuota: 15,
    monthlyBookingCap: 3500,
    planTier: 'pro',
    billingCycle: 'annual',
    status: 'active',
    entitlements: {
      smsReminders: true,
      signedRxPdf: true,
      whatsappAlerts: true,
      multiBranchIsolation: false,
    },
    updatedAt: '2026-11-25T16:10:00Z',
  },
  {
    id: 'fac_pun_019',
    name: 'Deccan Diagnostics & OPD',
    location: 'Kothrud, Pune',
    cityCode: 'pun',
    doctorsCount: 5,
    staffCount: 4,
    monthlyBookings: 620,
    doctorQuota: 5,
    staffQuota: 5,
    monthlyBookingCap: 1000,
    planTier: 'starter',
    billingCycle: 'monthly',
    status: 'trial',
    entitlements: {
      smsReminders: true,
      signedRxPdf: false,
      whatsappAlerts: false,
      multiBranchIsolation: false,
    },
    updatedAt: '2026-11-29T11:05:00Z',
  },
  {
    id: 'fac_mum_008',
    name: 'Malabar Hill Family Practice',
    location: 'Walkeshwar, Mumbai',
    cityCode: 'mum',
    doctorsCount: 9,
    staffCount: 7,
    monthlyBookings: 1180,
    doctorQuota: 20,
    staffQuota: 15,
    monthlyBookingCap: 3500,
    planTier: 'pro',
    billingCycle: 'monthly',
    status: 'past_due',
    entitlements: {
      smsReminders: true,
      signedRxPdf: true,
      whatsappAlerts: false,
      multiBranchIsolation: false,
    },
    updatedAt: '2026-11-22T08:30:00Z',
  },
  {
    id: 'fac_blr_023',
    name: 'Indiranagar Paediatric Centre',
    location: '100 Feet Road, Bengaluru',
    cityCode: 'blr',
    doctorsCount: 26,
    staffCount: 19,
    monthlyBookings: 3750,
    doctorQuota: 60,
    staffQuota: 45,
    monthlyBookingCap: 15000,
    planTier: 'enterprise',
    billingCycle: 'annual',
    status: 'active',
    entitlements: {
      smsReminders: true,
      signedRxPdf: true,
      whatsappAlerts: true,
      multiBranchIsolation: true,
    },
    updatedAt: '2026-12-02T17:40:00Z',
  },
  {
    id: 'fac_nsk_006',
    name: 'Godavari Orthopaedic Care',
    location: 'College Road, Nashik',
    cityCode: 'nsk',
    doctorsCount: 4,
    staffCount: 3,
    monthlyBookings: 480,
    doctorQuota: 5,
    staffQuota: 5,
    monthlyBookingCap: 1000,
    planTier: 'starter',
    billingCycle: 'monthly',
    status: 'active',
    entitlements: {
      smsReminders: true,
      signedRxPdf: false,
      whatsappAlerts: false,
      multiBranchIsolation: false,
    },
    updatedAt: '2026-11-19T12:15:00Z',
  },
  {
    id: 'fac_hyd_015',
    name: 'Jubilee Hills Specialty Clinics',
    location: 'Road No. 36, Hyderabad',
    cityCode: 'hyd',
    doctorsCount: 41,
    staffCount: 28,
    monthlyBookings: 5640,
    doctorQuota: 60,
    staffQuota: 45,
    monthlyBookingCap: 15000,
    planTier: 'enterprise',
    billingCycle: 'annual',
    status: 'active',
    entitlements: {
      smsReminders: true,
      signedRxPdf: true,
      whatsappAlerts: true,
      multiBranchIsolation: true,
    },
    updatedAt: '2026-12-03T10:00:00Z',
  },
];

export const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud_101',
    facilityId: 'fac_nag_004',
    facilityName: 'Orange City Care Clinic',
    summary: 'Verified Pro Clinic entitlements (SMS Reminders, Signed Rx PDF)',
    actor: 'Platform Admin',
    timestamp: '2026-12-01T14:20:00Z',
  },
  {
    id: 'aud_102',
    facilityId: 'fac_blr_023',
    facilityName: 'Indiranagar Paediatric Centre',
    summary: 'Enabled Multi-Branch Schema Isolation for 3 satellite clinics',
    actor: 'Platform Admin',
    timestamp: '2026-12-02T17:40:00Z',
  },
  {
    id: 'aud_103',
    facilityId: 'fac_hyd_015',
    facilityName: 'Jubilee Hills Specialty Clinics',
    summary: 'Renewed Enterprise Group annual contract (60 doctor seats)',
    actor: 'Platform Admin',
    timestamp: '2026-12-03T10:00:00Z',
  },
];
