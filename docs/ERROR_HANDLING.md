# ERROR_HANDLING

All errors are handled centrally via `errorHandler` middleware (`backend/src/middlewares/errorHandler.ts`) and custom `AppError` subclasses (`backend/src/utils/errors.ts`).

## Error Response Format

```json
{
  "success": false,
  "message": "Human-readable summary",
  "code": "ERROR_CODE",
  "errors": [
    { "field": "doctorQuota", "message": "Doctor quota cannot be less than active doctors (12)" }
  ]
}
```

`errors` is omitted or empty when not field-specific.

## Standard Error Codes
- `VALIDATION_ERROR` (`400`) — Invalid query/param/body schema or types.
- `UNAUTHORIZED` (`401`) — Missing, malformed, or expired JWT.
- `INVALID_CREDENTIALS` (`401`) — Incorrect login email or password.
- `FORBIDDEN` (`403`) — Authenticated user lacks required role.
- `NOT_FOUND` (`404`) — Route or facility ID not found.
- `CONFLICT` (`409`) — Duplicate resource conflict.
- `BUSINESS_RULE_VIOLATION` (`422`) — Domain invariant violated (e.g. quota below current usage).
- `RATE_LIMIT_EXCEEDED` (`429`) — Too many requests.
- `INTERNAL_ERROR` (`500`) — Unexpected server error (stack trace logged internally only).
