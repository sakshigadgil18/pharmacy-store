# DECISIONS

## DEC-001
- **Decision:** Place the backend in `backend/` using TypeScript ESM runnable via Node 24 / `tsx` and sharing root `node_modules` dependencies (`express`, `dotenv`).
- **Why:** Matches Section 18 folder structure while avoiding duplicate package installations and network dependency bloat.
- **Alternatives considered:** Placing Express code directly in root `src/` or creating an isolated `backend/node_modules`.
- **Impact:** Clean separation between frontend (`src/`) and backend (`backend/`), with `npm run dev:backend` and `npm test` scripts accessible from root and `backend/`.
- **Date:** 2026-12-04

## DEC-002
- **Decision:** Use Node.js 24 built-in `node:sqlite` (`DatabaseSync`) with a file-backed SQLite database (`backend/data/medcore.sqlite`) and `:memory:` support for tests.
- **Why:** Provides real ACID SQL transactions, foreign keys, constraints, and indexes with zero external database setup or native C++ build dependencies on Windows.
- **Alternatives considered:** PostgreSQL (`pg`), MongoDB (`mongoose`), or JSON file storage.
- **Impact:** Repositories use parameterized SQL statements; schema + seed data initialize idempotently on boot.
- **Date:** 2026-12-04

## DEC-003
- **Decision:** Implement stateless HMAC-SHA256 JWT authentication (`node:crypto`) and `scrypt` password hashing with seeded `platform_admin` and `viewer` accounts.
- **Why:** Satisfies security requirements (no hardcoded/client-trusted `actor`, password hashing, RBAC) without adding heavyweight auth dependencies.
- **Alternatives considered:** Cookie sessions or leaving endpoints unauthenticated.
- **Impact:** All `/api/v1/*` business routes require a valid `Bearer` token; the frontend includes a lightweight sign-in modal/session handler while preserving existing UI flows.
- **Date:** 2026-12-04

## DEC-004
- **Decision:** Store `entitlements` in normalized columns or a dedicated JSON-validated / relational structure in `facilities` (`sms_reminders`, `signed_rx_pdf`, `whatsapp_alerts`, `multi_branch_isolation` boolean columns) mapped to the exact frontend `FacilityEntitlements` object shape.
- **Why:** The frontend expects `{ smsReminders, signedRxPdf, whatsappAlerts, multiBranchIsolation }` on every `FacilityRecord`, and explicit boolean columns enforce schema integrity in SQLite without extra joins.
- **Alternatives considered:** Separate `facility_entitlements` join table or opaque JSON blob.
- **Impact:** Repository maps snake_case columns cleanly to camelCase API DTOs matching `src/types/facility.ts`.
- **Date:** 2026-12-04

## DEC-005
- **Decision:** Keep canonical docs in root `/docs/` (and reference them from `backend/README.md` and root `README.md`).
- **Why:** Section 3 specifies `/docs/CONTEXT.md` etc.; keeping one canonical `/docs/` folder prevents drift.
- **Alternatives considered:** Duplicating docs in both `/docs/` and `/backend/docs/`.
- **Impact:** Single source of truth for AI context and developer documentation.
- **Date:** 2026-12-04
