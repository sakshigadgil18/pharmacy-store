# CONTEXT — MedCore Platform Admin

- **Project name:** MedCore Platform Admin
- **Project purpose:** Platform administration console for managing healthcare facility subscription plans, feature entitlements, seat/booking quotas, and tenant audit logs.
- **Target users:** MedCore Platform Administrators (and read-only ops/support viewers).
- **Core modules:**
  1. Authentication & RBAC (`auth`)
  2. Plans & Entitlement Catalog (`plans`)
  3. Facility Tenants & Quotas (`facilities`)
  4. Feature Entitlements (`entitlements`)
  5. Plan & Entitlement Audit Log (`auditLogs`)
- **Technology stack:**
  - Frontend: React 19, Vite 8, Tailwind CSS v4, TypeScript
  - Backend: Node.js 24 (`node:sqlite`, `node:crypto`, `node:test`), Express 4, TypeScript (`tsx` / native strip-types)
- **Backend architecture:** Layered modular REST API (`Routes -> Middlewares/Validators -> Controllers -> Services -> Repositories -> SQLite`) under `backend/src/` with `/api/v1` prefix.
- **Database:** SQLite (`node:sqlite` `DatabaseSync`, WAL mode, foreign keys enabled) at `backend/data/medcore.sqlite`.
- **Authentication strategy:** Stateless HMAC-SHA256 JWT (`Authorization: Bearer <token>`) with `scrypt`-hashed passwords.
- **Authorization strategy:** Role-based access control (`platform_admin` full access, `viewer` read-only). Actor identity is derived exclusively from the verified JWT.
- **Important integrations:** Optional `GEMINI_API_KEY` env support inherited from AI Studio template (not used by current facility/plan workflows).
- **Current implementation status:** Core backend APIs, SQLite schema/seeding, RBAC auth, unit/integration tests, and frontend API integration implemented.
- **Current development phase:** Phase 2 — Verification & Maintenance.
- **Important constraints:**
  - No separate PRD file or architecture diagram image exists in the repository; `metadata.json`, `design/Manage_Facility_Plan.html`, and the React frontend (`src/`) serve as primary sources of truth.
  - All API responses and error payloads must follow a consistent JSON envelope compatible with the frontend.
