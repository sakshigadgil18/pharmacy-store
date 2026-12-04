# TESTING

Test runner: Node.js built-in `node:test` + `node:assert/strict` executed via `tsx --test` against isolated `:memory:` SQLite databases.

## Test Coverage Strategy
1. **Unit tests (`backend/tests/unit/`)**:
   - Password hashing & verification (`scrypt` + `timingSafeEqual`)
   - JWT signing & verification (valid, expired, tampered)
   - Facility domain rules (MRR calculation, tenant ID generation, quota floor invariants)
2. **Integration tests (`backend/tests/integration/`)**:
   - Health check (`GET /api/v1/health`)
   - Auth (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`, invalid credentials, missing token)
   - RBAC (`viewer` allowed on GET, `403 FORBIDDEN` on POST/PUT/PATCH)
   - Facilities directory filtering, search, pagination, and metrics calculation
   - Provisioning a facility (`POST /api/v1/facilities`), quota defaults, and audit log creation
   - Plan update (`PUT /api/v1/facilities/:id/plan`) including `422 BUSINESS_RULE_VIOLATION` when quota < active usage
   - Single entitlement toggle (`PATCH /api/v1/facilities/:id/entitlements/:key`) and audit log verification
   - Validation error payloads (`400 VALIDATION_ERROR`) and not-found handling (`404 NOT_FOUND`)

## Running Tests
```powershell
npm test
```
