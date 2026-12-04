# DEPLOYMENT

## Environment Variables
See `.env.example`:
- `PORT` (default `4000`)
- `NODE_ENV` (`development` | `production` | `test`)
- `DATABASE_PATH` (default `./backend/data/medcore.sqlite`)
- `JWT_SECRET` (required in production, min 32 chars)
- `JWT_EXPIRES_IN` (default `8h`)
- `CORS_ORIGIN` (default `http://localhost:3000`)
- `VITE_API_BASE_URL` (frontend build-time API origin; leave unset when frontend and backend share an origin)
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

### Deploying the frontend on Vercel and the backend on Render
1. In Vercel, set `VITE_API_BASE_URL` to the Render backend's origin (for example, `https://your-service.onrender.com`; do not append `/api/v1`).
2. In Render, set `CORS_ORIGIN` to the exact Vercel site origin (for example, `https://your-app.vercel.app`).
3. Ensure Render has `NODE_ENV=production` and a `JWT_SECRET` of at least 32 characters.
4. Redeploy both services so the frontend is rebuilt with the API origin and the backend uses the updated CORS setting.
5. Check the backend health endpoint at `https://your-service.onrender.com/api/v1/health`.

## Logging & Monitoring
- Structured JSON logs to stdout (`timestamp`, `level`, `method`, `path`, `statusCode`, `durationMs`, `userId`).
- Sensitive headers (`Authorization`), passwords, and secrets are excluded from logs.
