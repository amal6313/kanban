# Design Document: Login API

## Overview

The Login API provides user authentication for the MiniKanban application via a `POST /api/auth/login` endpoint. Users submit their email and password; the system validates input, verifies credentials against the database, and returns signed JWT access and refresh tokens on success. The design builds on the existing `User` model, `passlib` password hashing, and `python-jose` JWT utilities already present in the codebase.

The endpoint follows FastAPI conventions established by the existing tasks router: a dedicated router module, Pydantic schemas for request/response validation, dependency injection for database sessions, and `HTTPException` for error signaling.

## Architecture

```mermaid
sequenceDiagram
    participant Client
    participant FastAPI as FastAPI Router
    participant Schema as Pydantic Validation
    participant Validator as Credential Validator
    participant DB as PostgreSQL (SQLAlchemy)
    participant TokenGen as Token Generator
    
    Client->>FastAPI: POST /api/auth/login {email, password}
    FastAPI->>Schema: Validate request body
    alt Validation fails
        Schema-->>Client: 422 Validation Error
    end
    FastAPI->>Validator: authenticate(email, password, db)
    Validator->>DB: SELECT user WHERE email = lower(email)
    alt User not found
        Validator-->>FastAPI: raise 401
    end
    Validator->>Validator: verify_password(password, user.hashed_password)
    alt Password mismatch
        Validator-->>FastAPI: raise 401
    end
    alt User inactive
        Validator-->>FastAPI: raise 401 (account deactivated)
    end
    Validator-->>FastAPI: User record
    FastAPI->>TokenGen: create_access_token(user.id)
    FastAPI->>TokenGen: create_refresh_token(user.id)
    TokenGen-->>FastAPI: access_token, refresh_token
    FastAPI-->>Client: 200 {access_token, refresh_token, token_type: "bearer"}
```

The architecture has three distinct layers:

1. **Validation Layer** — Pydantic schema enforces input shape, types, and constraints before any business logic executes.
2. **Authentication Layer** — A service function queries the database and performs constant-time password verification.
3. **Token Layer** — Extends the existing `create_access_token` utility with a new `create_refresh_token` function.

This separation ensures each layer is independently testable and follows the single-responsibility principle.

## Components and Interfaces

### 1. Router: `backend/app/routers/auth.py`

```python
router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/login", response_model=TokenResponse)
def login(credentials: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    ...
```

- Registers at `/api/auth/login`
- Depends on `get_db` for database session injection
- Delegates validation to Pydantic, authentication to service function

### 2. Schemas: `backend/app/schemas/auth.py`

```python
class LoginRequest(BaseModel):
    email: str  # Field(max_length=255, pattern for @ validation)
    password: str  # Field(min_length=8, max_length=128)

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
```

- `LoginRequest` enforces field presence, type, length constraints, and email format
- `TokenResponse` defines the success response shape

### 3. Authentication Service: `backend/app/auth/utils.py` (extended)

```python
def authenticate_user(email: str, password: str, db: Session) -> User:
    """Verify credentials. Returns User on success, raises HTTPException on failure."""
    ...

def create_refresh_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """Create a signed JWT with type=refresh claim."""
    ...
```

- `authenticate_user` encapsulates the lookup + verify + active-check logic
- `create_refresh_token` mirrors `create_access_token` but adds the `type: "refresh"` claim and uses a 7-day expiry

### 4. Registration in `main.py`

```python
from .routers import auth
app.include_router(auth.router)
```

## Data Models

### Existing: User Model (`backend/app/models/user.py`)

No changes required. The existing model already has all needed fields:

| Column | Type | Notes |
|--------|------|-------|
| `id` | int (PK) | Used as JWT `sub` claim |
| `email` | String(255), unique | Lookup key for authentication |
| `hashed_password` | String(255) | bcrypt hash verified via passlib |
| `is_active` | bool | Checked during authentication |
| `username` | String(100), unique | Not used in login flow |
| `role` | String(20) | Not used in login flow (future authorization) |

### Token Payload Structure

**Access Token Claims:**
```json
{
  "sub": "<user_id as string>",
  "exp": "<UTC now + 30 minutes>"
}
```

**Refresh Token Claims:**
```json
{
  "sub": "<user_id as string>",
  "type": "refresh",
  "exp": "<UTC now + 7 days>"
}
```

Both tokens are signed with HS256 using the `SECRET_KEY` environment variable (falls back to `"dev-secret-key-override-in-production"` in development).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Token round-trip integrity

*For any* valid user ID (positive integer), encoding it into an access token and then decoding that token with the same secret key and algorithm SHALL yield the same user ID string in the `sub` claim. The same property SHALL hold for refresh tokens, which additionally SHALL contain a `type` claim with value `"refresh"`.

**Validates: Requirements 3.1, 3.3, 3.4, 4.1, 4.3, 4.4**

### Property 2: Access token expiry is exactly 30 minutes from issuance

*For any* successfully generated access token, the `exp` claim minus the time of issuance SHALL equal exactly 1800 seconds (30 minutes).

**Validates: Requirements 3.2**

### Property 3: Refresh token expiry is exactly 7 days from issuance

*For any* successfully generated refresh token, the `exp` claim minus the time of issuance SHALL equal exactly 604800 seconds (7 days).

**Validates: Requirements 4.2**

### Property 4: Invalid credentials produce identical error messages

*For any* login attempt where either the email does not exist in the database or the password does not match the stored hash, the endpoint SHALL return a 401 status with a non-empty `detail` string, and the `detail` value SHALL be byte-identical across both failure modes.

**Validates: Requirements 2.2, 2.3, 6.1, 6.2**

### Property 5: Password length constraint enforcement

*For any* password string shorter than 8 characters or longer than 128 characters (including empty strings and whitespace-only strings shorter than 8 characters), the login endpoint SHALL return a 422 status code regardless of whether the email is valid, and the response body SHALL contain a validation error detail.

**Validates: Requirements 1.3, 1.5, 7.2, 7.3, 7.5**

### Property 6: Email case normalization

*For any* valid email string containing uppercase characters, the login endpoint SHALL produce the same authentication outcome as the fully-lowercased version of that email.

**Validates: Requirements 7.7**

### Property 7: Invalid email format is rejected

*For any* string that does not contain exactly one `@` character with non-empty local and domain parts, the login endpoint SHALL return a 422 status code with a validation error.

**Validates: Requirements 1.4**

## Error Handling

| Scenario | HTTP Status | Response Body |
|----------|-------------|---------------|
| Missing/empty email | 422 | `{"detail": [{"loc": ["body", "email"], "msg": "...", "type": "..."}]}` |
| Missing/empty password | 422 | `{"detail": [{"loc": ["body", "password"], "msg": "...", "type": "..."}]}` |
| Invalid email format | 422 | `{"detail": [{"loc": ["body", "email"], "msg": "...", "type": "..."}]}` |
| Password too short/long | 422 | `{"detail": [{"loc": ["body", "password"], "msg": "...", "type": "..."}]}` |
| Email not found | 401 | `{"detail": "Invalid credentials"}` |
| Wrong password | 401 | `{"detail": "Invalid credentials"}` |
| Account deactivated | 401 | `{"detail": "Account is deactivated"}` |
| Database error | 500 | `{"detail": "Internal server error"}` |

**Design Decisions:**

1. **Identical 401 messages for email-not-found and wrong-password** — Prevents user enumeration attacks. An attacker cannot determine whether an email is registered.
2. **Separate 401 for deactivated accounts** — A deliberate trade-off. Since the user already knows their credentials are correct (they registered), a specific message improves UX without aiding enumeration.
3. **Database errors caught and genericized** — A broad `try/except` around the DB query returns 500 with no internal details, preventing information leakage.
4. **Validation errors use FastAPI default format** — The 422 response structure matches FastAPI's built-in `RequestValidationError` handler, keeping frontend parsing consistent across all endpoints.

## Testing Strategy

### Unit Tests (pytest)

Focus on specific scenarios and edge cases:

- Login with valid credentials returns 200 and token fields
- Login with non-existent email returns 401
- Login with wrong password returns 401 with same message as non-existent email
- Login with deactivated user returns 401 with deactivation message
- Missing email field returns 422
- Missing password field returns 422
- Invalid email format (no @, multiple @, empty local/domain) returns 422
- Password too short (< 8 chars) returns 422
- Password too long (> 128 chars) returns 422
- Email exceeding 255 characters returns 422
- Database exception returns 500 with generic message
- Email lookup is case-insensitive
- Response contains `token_type: "bearer"`

### Property-Based Tests (Hypothesis)

Library: [Hypothesis](https://hypothesis.readthedocs.io/) for Python property-based testing.

Configuration: minimum 100 examples per property test (`@settings(max_examples=100)`).

Each property test references the design document property:

- **Feature: login-api, Property 1: Token round-trip integrity** — Generate random positive integer user IDs, encode into access and refresh tokens, decode with the same key, verify `sub` matches and refresh token contains `type: "refresh"`.
- **Feature: login-api, Property 2: Access token expiry is exactly 30 minutes** — Generate access tokens with `freezegun` or time mocking, verify `exp - now == 1800` seconds.
- **Feature: login-api, Property 3: Refresh token expiry is exactly 7 days** — Generate refresh tokens, verify `exp - now == 604800` seconds.
- **Feature: login-api, Property 4: Invalid credentials produce identical error messages** — Generate random non-existent emails and random wrong passwords for an existing user, verify the 401 response `detail` strings are byte-identical.
- **Feature: login-api, Property 5: Password length constraint enforcement** — Generate random strings with `len < 8` or `len > 128`, submit as password, verify 422 response regardless of email validity.
- **Feature: login-api, Property 6: Email case normalization** — Generate valid emails, apply random case transformations, verify the endpoint produces the same outcome for both variants.
- **Feature: login-api, Property 7: Invalid email format is rejected** — Generate strings without exactly one `@` or with empty local/domain parts, verify all return 422.

### Integration Tests

- Full login flow with real database (Docker test container)
- Verify returned tokens work with a protected endpoint
- Verify Content-Type headers are `application/json` for all response codes
