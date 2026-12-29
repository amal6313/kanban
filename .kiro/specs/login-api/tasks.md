# Implementation Plan: Login API

## Overview

Implement the `POST /api/auth/login` endpoint for the MiniKanban application. The implementation adds Pydantic schemas for request/response validation, extends the existing auth utilities with `authenticate_user` and `create_refresh_token`, creates a new auth router, and wires everything into the FastAPI app. Tests use pytest with Hypothesis for property-based testing.

## Tasks

- [x] 1. Create auth schemas and extend auth utilities
  - [x] 1.1 Create Pydantic schemas for login request and token response
    - Create `backend/app/schemas/auth.py` with `LoginRequest` and `TokenResponse` classes
    - `LoginRequest`: email (max 255 chars, must contain exactly one `@` with non-empty local/domain), password (min 8, max 128 chars)
    - `TokenResponse`: access_token (str), refresh_token (str), token_type (str, default "bearer")
    - Export schemas in `backend/app/schemas/__init__.py`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 5.1, 5.2, 7.2, 7.3_

  - [x] 1.2 Add `authenticate_user` and `create_refresh_token` to auth utilities
    - Add `authenticate_user(email: str, password: str, db: Session) -> User` to `backend/app/auth/utils.py`
    - Performs case-insensitive email lookup (lowercased), verifies password with constant-time bcrypt, checks `is_active`
    - Raises `HTTPException(401)` with "Invalid credentials" for missing user or wrong password
    - Raises `HTTPException(401)` with "Account is deactivated" for inactive user
    - Add `create_refresh_token(data: dict, expires_delta: timedelta | None = None) -> str` with `type: "refresh"` claim and 7-day default expiry
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 4.1, 4.2, 4.3, 4.4, 6.1, 6.2, 7.4, 7.7_

- [x] 2. Implement auth router and register in main app
  - [x] 2.1 Create the auth router with login endpoint
    - Create `backend/app/routers/auth.py` with `POST /api/auth/login` endpoint
    - Use `LoginRequest` for request body validation, `TokenResponse` as response model
    - Call `authenticate_user`, then generate access and refresh tokens with user ID as `sub` claim
    - Wrap database errors in try/except returning 500 with "Internal server error"
    - _Requirements: 1.1, 2.1, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 6.3, 7.1_

  - [x] 2.2 Register auth router in main.py
    - Import and include `auth.router` in `backend/app/main.py`
    - _Requirements: 1.1_

- [x] 3. Checkpoint - Verify endpoint works
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Write tests for login API
  - [ ] 4.1 Write unit tests for login endpoint
    - Create `backend/tests/test_auth_login.py`
    - Test valid login returns 200 with access_token, refresh_token, and token_type "bearer"
    - Test non-existent email returns 401 with "Invalid credentials"
    - Test wrong password returns 401 with same message as non-existent email
    - Test deactivated user returns 401 with "Account is deactivated"
    - Test missing email returns 422
    - Test missing password returns 422
    - Test invalid email format (no @, multiple @, empty local/domain) returns 422
    - Test password too short (< 8 chars) returns 422
    - Test password too long (> 128 chars) returns 422
    - Test email exceeding 255 characters returns 422
    - Test email lookup is case-insensitive
    - Test database exception returns 500 with "Internal server error"
    - Use FastAPI TestClient with mocked/test database session
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 2.2, 2.3, 2.4, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 7.2, 7.3, 7.5, 7.6, 7.7_

  - [ ]* 4.2 Write property test for token round-trip integrity
    - **Property 1: Token round-trip integrity**
    - Generate random positive integer user IDs, encode into access and refresh tokens, decode with same key, verify `sub` matches and refresh token contains `type: "refresh"`
    - **Validates: Requirements 3.1, 3.3, 3.4, 4.1, 4.3, 4.4**

  - [ ]* 4.3 Write property test for access token expiry
    - **Property 2: Access token expiry is exactly 30 minutes from issuance**
    - Generate access tokens with time mocking, verify `exp - now == 1800` seconds
    - **Validates: Requirements 3.2**

  - [ ]* 4.4 Write property test for refresh token expiry
    - **Property 3: Refresh token expiry is exactly 7 days from issuance**
    - Generate refresh tokens with time mocking, verify `exp - now == 604800` seconds
    - **Validates: Requirements 4.2**

  - [ ]* 4.5 Write property test for identical error messages on invalid credentials
    - **Property 4: Invalid credentials produce identical error messages**
    - Generate random non-existent emails and wrong passwords for existing user, verify 401 response `detail` strings are byte-identical
    - **Validates: Requirements 2.2, 2.3, 6.1, 6.2**

  - [ ]* 4.6 Write property test for password length constraint enforcement
    - **Property 5: Password length constraint enforcement**
    - Generate random strings with `len < 8` or `len > 128`, submit as password, verify 422 regardless of email validity
    - **Validates: Requirements 1.3, 1.5, 7.2, 7.3, 7.5**

  - [ ]* 4.7 Write property test for email case normalization
    - **Property 6: Email case normalization**
    - Generate valid emails, apply random case transformations, verify same authentication outcome
    - **Validates: Requirements 7.7**

  - [ ]* 4.8 Write property test for invalid email format rejection
    - **Property 7: Invalid email format is rejected**
    - Generate strings without exactly one `@` or with empty local/domain parts, verify 422
    - **Validates: Requirements 1.4**

- [ ] 5. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The implementation uses the existing `User` model, `verify_password`, and `create_access_token` utilities without modification
- New additions: `authenticate_user`, `create_refresh_token` in auth/utils.py; `LoginRequest`, `TokenResponse` schemas; auth router

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4"] },
    { "id": 4, "tasks": ["4.5", "4.6", "4.7", "4.8"] }
  ]
}
```
