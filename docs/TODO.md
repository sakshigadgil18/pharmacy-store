# TODO

- [x] Inspect project structure, design assets, and React frontend
- [x] Create `/docs` AI context system
- [x] Configure backend environment, logger, and SQLite database (`node:sqlite`) with seed data
- [x] Implement centralized error handling, security headers, CORS, and rate limiting
- [x] Implement authentication (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`) and RBAC middleware
- [x] Implement plans catalog module (`GET /api/v1/plans`)
- [x] Implement facilities module (`GET`, `GET :id`, `POST`, `PUT :id/plan`)
- [x] Implement entitlements toggle (`PATCH /api/v1/facilities/:id/entitlements/:key`)
- [x] Implement audit logs module (`GET /api/v1/audit-logs`)
- [x] Add unit & integration test suites and verify all tests pass
- [x] Wire React frontend (`src/`) to `/api/v1` via Vite proxy and lightweight login session
- [x] Update `README.md`, `docs/CHANGELOG.md`, `docs/REQUIREMENTS.md`, `docs/MEMORY.md`, and `docs/TODO.md`
