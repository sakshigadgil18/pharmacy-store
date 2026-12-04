# SECURITY

- **Authentication:** Bearer JWT (HMAC-SHA256 signed with `JWT_SECRET`, configurable expiration `JWT_EXPIRES_IN`, default `8h`).
- **Password Hashing:** `crypto.scryptSync` with random 16-byte per-user salt (`salt:hash`) and `crypto.timingSafeEqual` verification.
- **Authorization:** Middleware enforces authentication (`authenticate`) and role checks (`authorize(['platform_admin'])`). Never trust `actor`, `role`, or `userId` from client payloads.
- **Security Headers:** Custom Express middleware sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-XSS-Protection: 0`, `Cross-Origin-Resource-Policy: same-site`, and disables `X-Powered-By`.
- **CORS:** Restricted to configured `CORS_ORIGIN` (default `http://localhost:3000`).
- **Rate Limiting:** In-memory sliding/fixed-window rate limiter on `/api/v1/auth/login` (e.g. 20 requests/15 min per IP) and general API limiter (e.g. 300 requests/15 min per IP).
- **SQL Injection Prevention:** 100% parameterized prepared statements via `node:sqlite`.
- **Sensitive Data Handling:** `password_hash`, `JWT_SECRET`, and `GEMINI_API_KEY` are never logged or returned in API responses.
- **Error Leakage:** Production responses omit stack traces and raw SQLite error details.
