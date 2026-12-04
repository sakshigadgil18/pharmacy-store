# DEPLOYMENT

## Environment Variables
See `.env.example`:
- `PORT` (default `4000`)
- `NODE_ENV` (`development` | `production` | `test`)
- `DATABASE_PATH` (default `./backend/data/medcore.sqlite`)
- `JWT_SECRET` (required in production, min 32 chars)
- `JWT_EXPIRES_IN` (default `8h`)
- `CORS_ORIGIN` (default `http://localhost:3000`)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` (initial seeded admin; override in production)
- `GEMINI_API_KEY` (optional, inherited from AI Studio template)
- `APP_URL` (optional, inherited from AI Studio template)

## Development
1. Copy `.env.example` to `.env` and set secrets.
2. Run backend: `npm run dev:backend` (runs Express API on port `4000`).
3. Run frontend: `npm run dev` (runs Vite on port `3000`, proxying `/api` to `http://localhost:4000`).

## Production
1. Build frontend: `npm run build`
2. Start backend: `npm run start:backend`
3. Health check endpoint: `GET /api/v1/health`

## Logging & Monitoring
- Structured JSON logs to stdout (`timestamp`, `level`, `method`, `path`, `statusCode`, `durationMs`, `userId`).
- Sensitive headers (`Authorization`), passwords, and secrets are excluded from logs.
