# MedCore Platform Admin

Platform administration console for managing healthcare facility subscription plans, feature entitlements, seat/booking quotas, and audit logs.

## Tech Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, TypeScript (`src/`)
- **Backend:** Node.js 24, Express 4, SQLite (`node:sqlite`), TypeScript (`backend/`)

## Requirements
- Node.js 24+ (uses built-in `node:sqlite` and `node:test`)
- npm 10+

## Installation & Environment Setup
1. Install dependencies:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` and configure secrets (especially `JWT_SECRET` for non-dev environments):
   ```powershell
   Copy-Item .env.example .env
   ```

## Running Locally
Start the backend API (`http://localhost:4000`) and Vite frontend (`http://localhost:3000`, proxying `/api` to `:4000`):
```powershell
npm run dev:backend
npm run dev
```

## Testing & Typechecking
```powershell
npm test
npm run lint
```

## Documentation
All architecture, API contracts, database schema, business rules, and decisions live in [`docs/`](docs/CONTEXT.md).

## Project Structure
- `src/` — React frontend SPA
- `backend/` — Express + SQLite REST API and test suites
- `docs/` — Persistent project context, API contract, schema, and decisions

## Deployment
1. Build frontend assets: `npm run build`
2. Start backend in production (`NODE_ENV=production` with a 32+ char `JWT_SECRET`): `npm run start:backend`
3. Verify readiness: `GET /api/v1/health`
