# DATABASE

Engine: SQLite via Node.js 24 `node:sqlite` (`DatabaseSync`) with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`.

## Entities

### `users`
| Field | Type | Constraints |
|---|---|---|
| `id` | TEXT | PRIMARY KEY |
| `email` | TEXT | NOT NULL UNIQUE |
| `name` | TEXT | NOT NULL |
| `role` | TEXT | NOT NULL CHECK (`role IN ('platform_admin', 'viewer')`) |
| `password_hash` | TEXT | NOT NULL (never returned by APIs) |
| `is_active` | INTEGER | NOT NULL DEFAULT 1 |
| `created_at` | TEXT | NOT NULL |
| `updated_at` | TEXT | NOT NULL |

### `facilities`
| Field | Type | Constraints |
|---|---|---|
| `id` | TEXT | PRIMARY KEY (e.g. `fac_nag_004`) |
| `name` | TEXT | NOT NULL |
| `location` | TEXT | NOT NULL |
| `city_code` | TEXT | NOT NULL |
| `doctors_count` | INTEGER | NOT NULL CHECK (`doctors_count >= 1`) |
| `staff_count` | INTEGER | NOT NULL CHECK (`staff_count >= 1`) |
| `monthly_bookings` | INTEGER | NOT NULL DEFAULT 0 CHECK (`monthly_bookings >= 0`) |
| `doctor_quota` | INTEGER | NOT NULL CHECK (`doctor_quota >= doctors_count`) |
| `staff_quota` | INTEGER | NOT NULL CHECK (`staff_quota >= staff_count`) |
| `monthly_booking_cap` | INTEGER | NOT NULL CHECK (`monthly_booking_cap >= 100`) |
| `plan_tier` | TEXT | NOT NULL CHECK (`plan_tier IN ('starter', 'pro', 'enterprise')`) |
| `billing_cycle` | TEXT | NOT NULL CHECK (`billing_cycle IN ('monthly', 'annual')`) |
| `status` | TEXT | NOT NULL CHECK (`status IN ('active', 'trial', 'past_due')`) |
| `ent_sms_reminders` | INTEGER | NOT NULL DEFAULT 0 CHECK (`ent_sms_reminders IN (0, 1)`) |
| `ent_signed_rx_pdf` | INTEGER | NOT NULL DEFAULT 0 CHECK (`ent_signed_rx_pdf IN (0, 1)`) |
| `ent_whatsapp_alerts` | INTEGER | NOT NULL DEFAULT 0 CHECK (`ent_whatsapp_alerts IN (0, 1)`) |
| `ent_multi_branch_isolation` | INTEGER | NOT NULL DEFAULT 0 CHECK (`ent_multi_branch_isolation IN (0, 1)`) |
| `created_at` | TEXT | NOT NULL |
| `updated_at` | TEXT | NOT NULL |

### `audit_logs`
| Field | Type | Constraints |
|---|---|---|
| `id` | TEXT | PRIMARY KEY (`aud_...`) |
| `facility_id` | TEXT | NOT NULL REFERENCES `facilities(id)` ON DELETE CASCADE |
| `facility_name` | TEXT | NOT NULL |
| `summary` | TEXT | NOT NULL |
| `actor_id` | TEXT | NULL REFERENCES `users(id)` ON DELETE SET NULL |
| `actor` | TEXT | NOT NULL |
| `timestamp` | TEXT | NOT NULL |

## Indexes
- `idx_facilities_plan_status` on `facilities(plan_tier, status)` — supports directory filtering.
- `idx_facilities_updated_at` on `facilities(updated_at DESC)` — supports deterministic ordering.
- `idx_audit_logs_timestamp` on `audit_logs(timestamp DESC)` — supports reverse-chronological audit log retrieval.
- `idx_audit_logs_facility_id` on `audit_logs(facility_id, timestamp DESC)` — supports per-facility audit lookup.

## Soft Deletion & Audit Strategy
- Facilities are not currently deleted in the UI; `status` (`active`, `trial`, `past_due`) governs tenant lifecycle.
- Every facility creation, plan update, and entitlement toggle writes an immutable `audit_logs` row inside the same SQLite transaction.
