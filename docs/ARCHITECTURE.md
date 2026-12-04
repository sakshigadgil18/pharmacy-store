# ARCHITECTURE

## System Overview

- **Frontend:** React 19 + Vite 8 SPA (`src/`), proxying `/api/v1/*` requests to the backend in development and served cleanly in production.
- **Backend:** Express 4 REST API (`backend/src/`) running on Node.js 24.
- **API Layer:** Versioned `/api/v1` routes with centralized JSON error handling, security headers, CORS, rate limiting, and request logging.
- **Business Logic:** Service layer enforcing tenant quota invariants, MRR calculations, plan defaults, and transactional audit logging.
- **Database:** Embedded SQLite (`node:sqlite` `DatabaseSync`) with WAL mode, foreign keys, indexed queries, and idempotent startup seeding.
- **Authentication:** Stateless HMAC-SHA256 JWT tokens + `scrypt` password hashing.
- **External Services:** None required for core operation (`GEMINI_API_KEY` reserved in `.env.example` for optional future AI features).
- **Storage / Caching / Queues:** Not required for current scale; SQLite handles persistence and atomic transactions directly.
- **Deployment:** Single Node.js backend service (`backend/`) + built Vite static assets (`dist/`).

## Request Data Flow

```text
Frontend (React SPA)
   ↓  HTTP /api/v1/*
Express App (Helmet-style headers, CORS, Rate Limit, JSON Parser, Request Logger)
   ↓
Route (/api/v1/facilities, /api/v1/auth, /api/v1/audit-logs, /api/v1/plans)
   ↓
Middleware (authenticate -> authorize -> validateRequest)
   ↓
Controller (parse request, call service, format HTTP response)
   ↓
Service (business rules, quota checks, MRR calculation, SQLite transactions)
   ↓
Repository (parameterized SQL queries)
   ↓
SQLite Database (backend/data/medcore.sqlite)
```
