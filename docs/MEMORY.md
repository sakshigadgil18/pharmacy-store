# PROJECT MEMORY

## Current State
- **Backend status:** Complete and verified (`npm run lint`, `npm run build`, `npm test`, and live server smoke test all passing).
- **Current module:** All core modules complete.
- **Current phase:** Production-ready baseline achieved.

## Completed
- `/docs/` AI context system (`CONTEXT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `DATABASE.md`, `DECISIONS.md`, `BUSINESS_RULES.md`, `SECURITY.md`, `ERROR_HANDLING.md`, `VALIDATION.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `TODO.md`, `MEMORY.md`).
- Config, env loader with production secret guard, structured logger with secret redaction (`backend/src/config/`).
- SQLite schema (`users`, `facilities`, `audit_logs`), indexes, transactions, and idempotent seeding (`backend/src/config/database.ts`).
- Security headers, CORS, rate limiter, request logger, centralized error handler (`backend/src/middlewares/`).
- Auth (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`) + RBAC (`platform_admin`, `viewer`).
- Plans catalog (`GET /api/v1/plans`), Facilities CRUD/plan updates (`GET`, `GET :id`, `POST`, `PUT :id/plan`), Entitlements toggle (`PATCH :id/entitlements/:key`), Audit Logs (`GET /api/v1/audit-logs`), Health (`GET /api/v1/health`).
- React frontend wired to `/api/v1/*` via Vite proxy (`src/api/client.ts`, `src/App.tsx`, `vite.config.ts`).
- Unit & integration test suite (`backend/tests/` — 14 tests across 5 suites).

## In Progress
- None.

## Important Decisions
- `DEC-001`: Backend in `backend/` using TypeScript ESM + root `node_modules` (`express`, `dotenv`, `tsx`).
- `DEC-002`: Built-in `node:sqlite` (`DatabaseSync`, WAL mode, foreign keys) for zero-dependency ACID persistence.
- `DEC-003`: Stateless HMAC-SHA256 JWT + `scrypt` password hashing; actor identity derived strictly from verified JWT.
- `DEC-004`: Facility entitlements stored as constrained boolean columns mapped to `FacilityEntitlements` DTO.
- `DEC-005`: Canonical docs live in root `/docs/`.

## Important Constraints
- Windows environment running Node v24.11.0 (`node:sqlite` emits standard ExperimentalWarning).
- Never hardcode secrets or return `password_hash` / `JWT_SECRET` in API responses or logs.
- Quotas (`doctorQuota`, `staffQuota`, `monthlyBookingCap`) cannot be reduced below current active facility counts/bookings (`422 BUSINESS_RULE_VIOLATION`).

## Known Issues
- None.

## Next Actions
- Create `.env` from `.env.example` with production secrets before deploying (`NODE_ENV=production` requires 32+ char `JWT_SECRET`).

## Important Files
- `backend/src/app.ts` — Express app composition and route wiring.
- `backend/src/server.ts` — HTTP server bootstrap and graceful shutdown.
- `backend/src/config/database.ts` — SQLite schema, transactions, and seed data.
- `backend/src/services/facility.service.ts` — Core business rules, MRR, and transactional audit logging.
- `src/api/client.ts` — Typed frontend API client for `/api/v1`.
- `docs/API_CONTRACT.md` — Authoritative endpoint request/response specification.
