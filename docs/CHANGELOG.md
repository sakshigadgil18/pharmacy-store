# CHANGELOG

## [2026-12-04]
### Added
- Created `/docs` AI context documentation system (`CONTEXT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `DATABASE.md`, `DECISIONS.md`, `BUSINESS_RULES.md`, `SECURITY.md`, `ERROR_HANDLING.md`, `VALIDATION.md`, `TESTING.md`, `DEPLOYMENT.md`, `TODO.md`, `MEMORY.md`).
- Implemented modular Express + TypeScript backend in `backend/src/` with `node:sqlite` persistence (`users`, `facilities`, `audit_logs`) and idempotent startup seeding.
- Implemented HMAC-SHA256 JWT authentication, `scrypt` password hashing, RBAC (`platform_admin`, `viewer`), security headers, CORS, rate limiting, and centralized error handling.
- Implemented `/api/v1/health`, `/api/v1/auth/*`, `/api/v1/plans`, `/api/v1/facilities/*`, and `/api/v1/audit-logs` endpoints.
- Added unit and integration test suites (`backend/tests/unit/`, `backend/tests/integration/` — 14 tests across 5 suites) and verified live server startup against SQLite.
- Wired React frontend (`src/App.tsx`, `src/api/client.ts`, `vite.config.ts`) to `/api/v1` with session sign-in.

### Changed
- Updated `.env.example`, `.gitignore`, root `package.json` scripts, and `README.md`.
