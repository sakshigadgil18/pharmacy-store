# API_CONTRACT

Base URL: `/api/v1`

Standard success envelope:
```json
{
  "success": true,
  "data": {}
}
```

## Health

### `GET /api/v1/health`
- **Auth:** Public
- **Authorization:** None
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-12-04T05:30:00.000Z"
  }
}
```
- **Errors:** `503` if DB unavailable.

## Auth

### `POST /api/v1/auth/login`
- **Auth:** Public
- **Authorization:** None
- **Request:**
```json
{
  "email": "admin@medcore.in",
  "password": "string"
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "usr_admin_001",
      "email": "admin@medcore.in",
      "name": "Platform Admin",
      "role": "platform_admin"
    }
  }
}
```
- **Validation:** Valid email format, non-empty password.
- **Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMIT_EXCEEDED`.

### `GET /api/v1/auth/me`
- **Auth:** Bearer JWT
- **Authorization:** Any authenticated user (`platform_admin`, `viewer`)
- **Response (`200 OK`):** `{ "success": true, "data": { "user": { "id", "email", "name", "role" } } }`
- **Errors:** `401 UNAUTHORIZED`.

## Plans & Entitlements Catalog

### `GET /api/v1/plans`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`, `viewer`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "plans": { "starter": {}, "pro": {}, "enterprise": {} },
    "entitlements": []
  }
}
```

## Facilities

### `GET /api/v1/facilities`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`, `viewer`
- **Query Params:**
  - `search` (optional string — matches `id`, `name`, `location` case-insensitively)
  - `planTier` (optional: `all` | `starter` | `pro` | `enterprise`)
  - `status` (optional: `all` | `active` | `trial` | `past_due`)
  - `page` (optional integer >= 1, default `1`)
  - `limit` (optional integer 1..100, default `50`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "facilities": [],
    "metrics": {
      "totalFacilities": 8,
      "totalDoctors": 149,
      "totalBookings": 20120,
      "totalMrr": 203319
    },
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 8,
      "totalPages": 1
    }
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.

### `GET /api/v1/facilities/:id`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`, `viewer`
- **Response (`200 OK`):** `{ "success": true, "data": { "facility": { ... } } }`
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `404 NOT_FOUND`.

### `POST /api/v1/facilities`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`
- **Request:**
```json
{
  "name": "Wardha Road Heart & Care Clinic",
  "location": "Dharampeth, Nagpur",
  "cityCode": "nag",
  "planTier": "pro",
  "billingCycle": "monthly",
  "status": "active",
  "doctorsCount": 6,
  "staffCount": 4
}
```
- **Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "facility": { "...FacilityRecord..." },
    "auditEntry": { "...AuditLogEntry..." }
  }
}
```
- **Validation:** `name` (2..120 chars), `location` (2..120 chars), `cityCode` (2..3 alpha chars), `planTier` (`starter|pro|enterprise`), `billingCycle` (`monthly|annual`), `status` (`active|trial`), `doctorsCount` (1..200), `staffCount` (1..200).
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`.

### `PUT /api/v1/facilities/:id/plan`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`
- **Request:**
```json
{
  "planTier": "enterprise",
  "billingCycle": "annual",
  "status": "active",
  "doctorQuota": 60,
  "staffQuota": 45,
  "monthlyBookingCap": 15000,
  "entitlements": {
    "smsReminders": true,
    "signedRxPdf": true,
    "whatsappAlerts": true,
    "multiBranchIsolation": true
  }
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "facility": { "...FacilityRecord..." },
    "auditEntry": { "...AuditLogEntry..." }
  }
}
```
- **Validation:** `doctorQuota >= facility.doctorsCount` and `<= 500`, `staffQuota >= facility.staffCount` and `<= 500`, `monthlyBookingCap >= 100` (and `>= facility.monthlyBookings`), `status` (`active|trial|past_due`), all 4 entitlement booleans required.
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `422 BUSINESS_RULE_VIOLATION`.

### `PATCH /api/v1/facilities/:id/entitlements/:key`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`
- **Params:** `key` in `smsReminders | signedRxPdf | whatsappAlerts | multiBranchIsolation`
- **Request (optional):** `{ "enabled": true }` (if omitted, toggles current boolean value)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "facility": { "...FacilityRecord..." },
    "auditEntry": { "...AuditLogEntry..." }
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`.

## Audit Logs

### `GET /api/v1/audit-logs`
- **Auth:** Bearer JWT
- **Authorization:** `platform_admin`, `viewer`
- **Query Params:** `facilityId` (optional), `page` (default `1`), `limit` (1..100, default `50`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "auditLogs": [],
    "pagination": { "page": 1, "limit": 50, "total": 3, "totalPages": 1 }
  }
}
```
