# BUSINESS_RULES

- **BR-001 (Tenant ID Format):** Newly provisioned facility IDs follow `fac_<cityCode>_<nnn>`, where `cityCode` is normalized to 2–3 lowercase letters (default fallback `cli`) and `<nnn>` is zero-padded and unique across all facilities.
- **BR-002 (Quota Floor Invariant):** A facility's `doctorQuota` must always be `>= doctorsCount`, and `staffQuota` must always be `>= staffCount` (both capped at `500`).
- **BR-003 (Booking Cap Floor Invariant):** A facility's `monthlyBookingCap` must be `>= 100` and `>= monthlyBookings`.
- **BR-004 (Provisioning Defaults):** New facilities start with `monthlyBookings = 0`, initial `status` of `active` or `trial` (not `past_due`), `doctorQuota = max(doctorsCount, plan.defaultDoctorQuota)`, `staffQuota = max(staffCount, plan.defaultStaffQuota)`, `monthlyBookingCap = plan.defaultMonthlyBookingCap`, and entitlements derived from `plan.includedEntitlements`.
- **BR-005 (Entitlement Override Flexibility):** Entitlements default to the selected plan tier's `includedEntitlements`, but a Platform Admin may explicitly enable or disable individual entitlements per facility (e.g., enabling `whatsappAlerts` on a `pro` clinic).
- **BR-006 (MRR Calculation):** Platform Monthly Recurring Revenue (`totalMrr`) sums all facilities' effective monthly rates: `plan.monthlyPriceInr` for `monthly` billing cycles, or `Math.round(plan.annualPriceInr / 12)` for `annual` billing cycles.
- **BR-007 (Immutable Audit Trail):** Every facility creation, plan/quota update, and single-entitlement toggle must atomically record an audit log entry (`id`, `facilityId`, `facilityName`, `summary`, `actor`, `timestamp`).
- **BR-008 (Actor Integrity):** Audit `actor` and `actor_id` must come from the authenticated user identity on the server, never from request body payloads.
- **BR-009 (Role Enforcement):** Read operations allow `platform_admin` and `viewer`; all state-changing operations require `platform_admin`.
