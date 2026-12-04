# REQUIREMENTS

Derived from `metadata.json`, `design/Manage_Facility_Plan.html`, and `src/`. Items not explicitly present in the frontend or metadata are marked `ASSUMPTION`.

## REQ-001
- **Description:** List all healthcare facility tenants with search (name, location, tenant ID), plan tier filter (`starter`, `pro`, `enterprise`), billing status filter (`active`, `trial`, `past_due`), and aggregate platform metrics (total facilities, active doctors, monthly bookings, MRR).
- **Source:** `src/components/FacilitiesDirectoryView.tsx`
- **Priority:** High
- **Backend impact:** `GET /api/v1/facilities` + metrics aggregation service
- **Status:** Completed

## REQ-002
- **Description:** Provision a new healthcare facility tenant with name, location, 3-letter region `cityCode`, plan tier, billing cycle (`monthly` | `annual`), initial status (`active` | `trial`), initial doctors count, and support staff count. Auto-generate tenant ID `fac_<cityCode>_<nnn>`, apply plan default quotas (at least current counts) and default entitlements, and record an audit log entry.
- **Source:** `src/components/AddFacilityModal.tsx`, `src/App.tsx`
- **Priority:** High
- **Backend impact:** `POST /api/v1/facilities` + transactional audit log creation
- **Status:** Completed

## REQ-003
- **Description:** View and update a facility's subscription plan tier, billing cycle, billing status, doctor quota, staff quota, monthly booking cap, and feature entitlements (`smsReminders`, `signedRxPdf`, `whatsappAlerts`, `multiBranchIsolation`), persisting `updatedAt` and recording an audit log entry.
- **Source:** `src/components/ManageFacilityPlanView.tsx`, `src/App.tsx`
- **Priority:** High
- **Backend impact:** `GET /api/v1/facilities/:id`, `PUT /api/v1/facilities/:id/plan`
- **Status:** Completed

## REQ-004
- **Description:** Toggle an individual feature entitlement for a facility from the Entitlement Matrix view and record an audit log entry describing the enabled/disabled entitlement.
- **Source:** `src/components/FacilitiesDirectoryView.tsx`, `src/App.tsx`
- **Priority:** High
- **Backend impact:** `PATCH /api/v1/facilities/:id/entitlements/:key`
- **Status:** Completed

## REQ-005
- **Description:** Retrieve chronological plan and entitlement audit log entries (newest first, up to 50 per page or paginated) with facility metadata, summary, actor, and timestamp.
- **Source:** `src/components/FacilitiesDirectoryView.tsx`, `src/data/facilities.ts`
- **Priority:** High
- **Backend impact:** `GET /api/v1/audit-logs` + `audit_logs` table
- **Status:** Completed

## REQ-006
- **Description:** Expose canonical subscription plan definitions (`starter`, `pro`, `enterprise`) and entitlement catalog definitions so frontend and backend share one source of truth.
- **Source:** `src/data/facilities.ts`
- **Priority:** Medium
- **Backend impact:** `GET /api/v1/plans`
- **Status:** Completed

## REQ-007 (ASSUMPTION)
- **Description:** Authenticate administrative users via email/password (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`) and enforce RBAC (`platform_admin` for writes, `platform_admin` or `viewer` for reads) instead of trusting client-supplied `actor` strings.
- **Source:** ASSUMPTION (Security requirement; `src/App.tsx` currently hardcodes `actor: 'Platform Admin'`)
- **Priority:** High
- **Backend impact:** `users` table + auth middleware + auth routes
- **Status:** Completed

## REQ-008 (ASSUMPTION)
- **Description:** Provide a health check endpoint (`GET /api/v1/health`) verifying application and database readiness.
- **Source:** ASSUMPTION (Production readiness)
- **Priority:** Medium
- **Backend impact:** Health route + DB ping
- **Status:** Completed
