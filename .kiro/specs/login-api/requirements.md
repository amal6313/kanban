# Requirements Document

## Introduction

This document defines the requirements for the Login API feature of the MiniKanban application. The Login API allows users to authenticate by providing their email and password, receives validated JWT tokens (access and refresh), and handles authentication errors with clear messages. The endpoint follows the existing FastAPI patterns and integrates with the User model and auth utilities already present in the codebase.

## Glossary

- **Login_API**: The FastAPI endpoint at `POST /api/auth/login` responsible for authenticating users and issuing tokens.
- **User**: A registered individual with an email, username, hashed password, role, and active status stored in the `users` table.
- **Access_Token**: A short-lived JWT containing the user's identity claims, used to authorize requests to protected endpoints.
- **Refresh_Token**: A longer-lived JWT used to obtain a new Access_Token without requiring the user to re-enter credentials.
- **Credential_Validator**: The component responsible for verifying that a provided email exists and the plaintext password matches the stored bcrypt hash.
- **Token_Generator**: The component responsible for creating signed JWTs with appropriate claims and expiry times.

## Requirements

### Requirement 1: Accept Login Credentials

**User Story:** As a user, I want to submit my email and password to the login endpoint, so that I can authenticate and receive tokens to access the application.

#### Acceptance Criteria

1. THE Login_API SHALL accept POST requests at `/api/auth/login` with a JSON body containing `email` (string, maximum 255 characters) and `password` (string, minimum 8 characters, maximum 128 characters) fields.
2. IF a request is received with a missing or empty `email` field, THEN THE Login_API SHALL return a 422 status code with a validation error detail message indicating the email field is required.
3. IF a request is received with a missing or empty `password` field, THEN THE Login_API SHALL return a 422 status code with a validation error detail message indicating the password field is required.
4. IF a request is received with an `email` field that does not contain exactly one `@` character with non-empty local and domain parts, THEN THE Login_API SHALL return a 422 status code with a validation error detail message indicating invalid email format.
5. IF a request is received with a `password` field shorter than 8 characters or longer than 128 characters, THEN THE Login_API SHALL return a 422 status code with a validation error detail message indicating invalid password length.

### Requirement 2: Validate User Credentials

**User Story:** As a user, I want the system to verify my email and password against stored records, so that only valid users can obtain authentication tokens.

#### Acceptance Criteria

1. WHEN a login request is received with a non-empty email (maximum 255 characters) and a non-empty password (maximum 128 characters), THE Credential_Validator SHALL query the database for a User record matching the provided email.
2. IF no User record exists for the provided email, THEN THE Login_API SHALL return a 401 status code with a detail message indicating invalid credentials without revealing whether the email or password was incorrect.
3. IF a User record exists but the provided password does not match the stored hashed password using bcrypt verification, THEN THE Login_API SHALL return a 401 status code with a detail message indicating invalid credentials without revealing whether the email or password was incorrect.
4. IF a User record exists and the password matches but the User `is_active` field is false, THEN THE Login_API SHALL return a 401 status code with a detail message indicating the account is deactivated.
5. WHEN a User record exists, the password matches the stored hash, and the User `is_active` field is true, THE Credential_Validator SHALL consider validation successful and pass the authenticated User record to the token generation step.
6. IF the login request is received with an empty or missing email or password field, THEN THE Login_API SHALL return a 422 status code with a detail message indicating the missing field.

### Requirement 3: Generate Access Token

**User Story:** As an authenticated user, I want to receive a short-lived access token, so that I can make authorized requests to protected API endpoints.

#### Acceptance Criteria

1. WHEN credentials are validated successfully, THE Token_Generator SHALL create an Access_Token containing the User `id` as a string value in the `sub` claim.
2. WHEN credentials are validated successfully, THE Token_Generator SHALL create an Access_Token with an `exp` claim set to exactly 30 minutes after the time of issuance.
3. THE Token_Generator SHALL sign the Access_Token using the HS256 algorithm and the SECRET_KEY loaded from the environment variable `SECRET_KEY`.
4. WHEN credentials are validated successfully, THE Token_Generator SHALL return the Access_Token as a URL-safe Base64-encoded JWT string consisting of three dot-separated segments (header, payload, signature).
5. IF the Token_Generator fails to encode or sign the Access_Token, THEN THE Token_Generator SHALL raise an error indicating that token creation failed without exposing the SECRET_KEY value.

### Requirement 4: Generate Refresh Token

**User Story:** As an authenticated user, I want to receive a longer-lived refresh token, so that I can obtain new access tokens without re-entering my credentials.

#### Acceptance Criteria

1. WHEN credentials are validated successfully, THE Token_Generator SHALL create a Refresh_Token containing the User `id` as the value of the `sub` claim encoded as a string.
2. WHEN credentials are validated successfully, THE Token_Generator SHALL create a Refresh_Token with an `exp` claim set to exactly 7 days (10,080 minutes) from the UTC time of issuance.
3. THE Token_Generator SHALL sign the Refresh_Token using the HS256 algorithm and the configured SECRET_KEY environment variable.
4. THE Token_Generator SHALL include a `type` claim with the literal string value "refresh" in the Refresh_Token payload to distinguish it from the Access_Token.
5. IF the SECRET_KEY environment variable is not configured, THEN THE Token_Generator SHALL fall back to the default development key and still produce a valid signed Refresh_Token.
6. WHEN credentials are validated successfully, THE Token_Generator SHALL return the Refresh_Token as a URL-safe string of no more than 1024 characters.

### Requirement 5: Return Token Response

**User Story:** As a user, I want to receive the tokens in a structured JSON response, so that the frontend can store and use them for subsequent requests.

#### Acceptance Criteria

1. WHEN authentication succeeds, THE Login_API SHALL return a 200 status code with a JSON body containing exactly three fields: `access_token` (non-empty string), `refresh_token` (non-empty string), and `token_type` (string).
2. WHEN authentication succeeds, THE Login_API SHALL set the `token_type` field to the literal value "bearer".
3. THE Login_API SHALL set the response Content-Type header to `application/json`.
4. IF authentication fails due to invalid credentials, THEN THE Login_API SHALL return a 401 status code with a JSON body containing a `detail` field that includes an error message indicating the credentials were incorrect.
5. IF the request body is missing required fields or contains malformed data, THEN THE Login_API SHALL return a 422 status code with a JSON body describing the validation error.

### Requirement 6: Error Response Consistency

**User Story:** As a frontend developer, I want consistent error response formatting, so that I can reliably parse and display error messages to users.

#### Acceptance Criteria

1. WHEN authentication fails due to invalid credentials or a deactivated account, THE Login_API SHALL return an error response with a JSON body containing a `detail` field set to a non-empty string describing the failure reason.
2. THE Login_API SHALL use identical error messages for "email not found" and "wrong password" scenarios to prevent user enumeration.
3. IF an unexpected database error occurs during authentication, THEN THE Login_API SHALL return a 500 status code with the `detail` field set to "Internal server error" and SHALL NOT include internal exception messages, stack traces, or database error details in the response body.
4. WHEN a validation error occurs due to malformed request input, THE Login_API SHALL return a 422 status code with a JSON body containing a `detail` field that holds an array of validation error objects, each including `loc`, `msg`, and `type` fields as per the default FastAPI validation error format.
5. THE Login_API SHALL set the response Content-Type header to `application/json` for all error responses (401, 422, and 500).

### Requirement 7: Input Sanitization and Security

**User Story:** As a security-conscious developer, I want the login endpoint to handle inputs safely, so that the system is protected from common attack vectors.

#### Acceptance Criteria

1. THE Login_API SHALL use parameterized database queries via SQLAlchemy ORM to prevent SQL injection.
2. THE Login_API SHALL enforce a maximum length of 255 characters for the `email` field and 128 characters for the `password` field, and a minimum length of 1 character for the `password` field.
3. IF the `email` field exceeds 255 characters or the `password` field exceeds 128 characters, THEN THE Login_API SHALL return a 422 status code with a validation error detail message indicating the field length constraint violation.
4. THE Credential_Validator SHALL use constant-time password comparison via passlib bcrypt verification to prevent timing attacks.
5. WHEN the `password` field is an empty string, THE Login_API SHALL return a 422 status code with a validation error detail message.
6. WHEN the `email` field is an empty string, THE Login_API SHALL return a 422 status code with a validation error detail message.
7. THE Login_API SHALL convert the `email` field to lowercase before querying the database to ensure case-insensitive email matching.
