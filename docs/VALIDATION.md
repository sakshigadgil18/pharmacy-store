# VALIDATION

All untrusted inputs (`req.body`, `req.query`, `req.params`) are validated by dedicated validator middleware before reaching controllers.

## Rules

### Auth (`POST /api/v1/auth/login`)
- `email`: required string, trimmed, valid email pattern, max 254 chars.
- `password`: required non-empty string, min 6 chars, max 128 chars.

### List Facilities (`GET /api/v1/facilities`)
- `search`: optional string, max 100 chars.
- `planTier`: optional enum `all | starter | pro | enterprise`.
- `status`: optional enum `all | active | trial | past_due`.
- `page`: optional positive integer (`>= 1`).
- `limit`: optional integer (`1..100`).

### Create Facility (`POST /api/v1/facilities`)
- `name`: required trimmed string, 2..120 chars.
- `location`: required trimmed string, 2..120 chars.
- `cityCode`: required string, 2..3 ASCII letters (`[a-zA-Z]{2,3}`), normalized lowercase.
- `planTier`: required enum `starter | pro | enterprise`.
- `billingCycle`: required enum `monthly | annual`.
- `status`: required enum `active | trial`.
- `doctorsCount`: required integer `1..200`.
- `staffCount`: required integer `1..200`.

### Update Facility Plan (`PUT /api/v1/facilities/:id/plan`)
- `:id`: required string matching `^fac_[a-z0-9_]+$`.
- `planTier`: required enum `starter | pro | enterprise`.
- `billingCycle`: required enum `monthly | annual`.
- `status`: required enum `active | trial | past_due`.
- `doctorQuota`: required integer `1..500` (cross-field: `>= facility.doctorsCount`).
- `staffQuota`: required integer `1..500` (cross-field: `>= facility.staffCount`).
- `monthlyBookingCap`: required integer `>= 100` (cross-field: `>= facility.monthlyBookings`).
- `entitlements`: required object containing booleans for `smsReminders`, `signedRxPdf`, `whatsappAlerts`, `multiBranchIsolation`.

### Toggle Single Entitlement (`PATCH /api/v1/facilities/:id/entitlements/:key`)
- `:id`: required string matching `^fac_[a-z0-9_]+$`.
- `:key`: required enum `smsReminders | signedRxPdf | whatsappAlerts | multiBranchIsolation`.
- `enabled`: optional boolean.

### List Audit Logs (`GET /api/v1/audit-logs`)
- `facilityId`: optional string matching `^fac_[a-z0-9_]+$`.
- `page`: optional positive integer (`>= 1`).
- `limit`: optional integer (`1..100`).
