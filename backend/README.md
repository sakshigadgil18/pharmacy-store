# MedCore Backend

Express 4 + TypeScript + SQLite (`node:sqlite`) REST API for MedCore Platform Admin.

## Commands (from repository root)
- `npm run dev:backend` — start backend with file watching on `PORT` (default `4000`)
- `npm run start:backend` — start backend without watcher
- `npm test` — run unit and integration tests (`node:test` via `tsx`)
- `npm run lint` — run TypeScript typechecking (`tsc --noEmit`)

## Architecture & Docs
See [`../docs/CONTEXT.md`](../docs/CONTEXT.md), [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md), and [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md).
