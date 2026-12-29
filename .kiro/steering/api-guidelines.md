# MiniKanban - API Guidelines

## Base URL

All endpoints are prefixed with `/api`.

## RESTful Resource Naming

- Use plural nouns: `/api/tasks`, `/api/users`
- Use resource IDs in paths: `/api/tasks/{task_id}`
- Nest only when a strong parent-child relationship exists (avoid deep nesting)

## HTTP Methods

| Method | Purpose | Success Code |
|--------|---------|--------------|
| GET | Retrieve resource(s) | 200 |
| POST | Create resource | 201 |
| PUT | Full/partial update | 200 |
| DELETE | Remove resource | 204 (no body) |

## Request/Response Format

- Content-Type: `application/json`
- Use Pydantic schemas for validation and serialization.
- Response models explicitly defined via `response_model` on each route.
- Use `exclude_unset=True` on updates to support partial payloads.

## Error Responses

Return errors as:
```json
{
  "detail": "Human-readable error message"
}
```

Standard HTTP status codes:
- `400` - Bad request / validation error
- `401` - Not authenticated
- `403` - Forbidden (insufficient role)
- `404` - Resource not found
- `422` - Unprocessable entity (Pydantic validation)

## Authentication (Planned)

- JWT Bearer tokens in `Authorization` header.
- Token endpoint: `POST /api/auth/login` returns `{ "access_token": "...", "token_type": "bearer" }`.
- Registration: `POST /api/auth/register`.
- Protected routes use a `get_current_user` dependency.

## Authorization

- Role field on User model: `admin` or `user`.
- Admin-only routes use a `require_admin` dependency.
- Resource ownership checked in route handlers (users can only modify their own tasks).

## Pagination (Future)

When list endpoints grow, support:
```
GET /api/tasks?skip=0&limit=20
```

Response includes items directly as a JSON array (current behavior) or wrapped:
```json
{
  "items": [...],
  "total": 42,
  "skip": 0,
  "limit": 20
}
```

## Versioning

- No URL versioning for now (single `/api` prefix).
- If breaking changes arise, introduce `/api/v2` alongside `/api` (treated as v1).
