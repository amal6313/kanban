# Design Document: User Authentication UI

## Overview

This design defines the frontend authentication system for MiniKanban. It introduces a login page, a protected dashboard, JWT token management, and route protection using React 18 with TypeScript and Tailwind CSS. The architecture follows the existing project conventions while adding type safety and utility-first styling.

The system integrates with the existing backend `POST /api/auth/login` endpoint which returns `{ access_token, refresh_token, token_type }`. The frontend decodes the JWT access token client-side (without verification) to extract user identity and expiration, using localStorage for token persistence across sessions.

## Architecture

```mermaid
graph TD
    subgraph Browser
        A[index.tsx] --> B[App.tsx]
        B --> C[AuthProvider]
        C --> D[React Router]
        D --> E[LoginPage]
        D --> F[ProtectedRoute]
        F --> G[Dashboard]
        G --> H[KanbanBoard - existing App.js]
    end

    subgraph Utilities
        I[authApi.ts]
        J[tokenStorage.ts]
    end

    subgraph Backend
        K[POST /api/auth/login]
    end

    E -->|credentials| I
    I -->|fetch + timeout| K
    K -->|TokenResponse| I
    I -->|tokens| J
    J -->|localStorage| C
    C -->|auth state| F
    C -->|auth state| E
```

### Data Flow

1. **Login**: User submits credentials → `authApi.login()` sends POST to backend → on success, `tokenStorage` persists tokens → `AuthContext` updates state → router redirects to Dashboard.
2. **App Init**: `AuthContext` reads tokens from `tokenStorage` → decodes access token → validates `exp` claim → sets authenticated state or clears invalid tokens.
3. **Logout**: User clicks logout → `AuthContext` calls `tokenStorage.clearTokens()` → state resets → router redirects to LoginPage.
4. **Route Protection**: `ProtectedRoute` reads `AuthContext` → if unauthenticated, redirects to login; if loading, shows spinner; if authenticated, renders children.

## Components and Interfaces

### Component Hierarchy

```mermaid
graph TD
    App[App.tsx] --> AuthProvider[AuthProvider]
    AuthProvider --> BrowserRouter[BrowserRouter]
    BrowserRouter --> Routes[Routes]
    Routes --> LoginRoute[Route path='/login']
    Routes --> DashboardRoute[Route path='/']
    LoginRoute --> LoginPage[LoginPage.tsx]
    DashboardRoute --> ProtectedRoute[ProtectedRoute.tsx]
    ProtectedRoute --> Dashboard[Dashboard.tsx]
    Dashboard --> KanbanBoard[App.js - existing board]
```

### AuthContext (`frontend/src/context/AuthContext.tsx`)

Provides authentication state and actions to the component tree.

```typescript
interface AuthUser {
  sub: string;       // user ID from JWT
  email?: string;    // extracted if present in token
}

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;       // true during initial token validation
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => void;
}

type LoginResult =
  | { success: true }
  | { success: false; error: string };
```

**Design Decision**: The `login` function lives in the context rather than the page component. This centralizes auth state mutations and keeps LoginPage purely presentational regarding state management.

### LoginPage (`frontend/src/pages/LoginPage.tsx`)

```typescript
interface LoginPageProps {}  // No props - uses AuthContext

// Internal state:
// - email: string
// - password: string
// - error: string | null
// - isSubmitting: boolean
// - validationErrors: { email?: string; password?: string }
```

**Behavior**:
- Renders centered form with email/password fields and submit button
- Client-side validation: checks for empty fields before submission
- Calls `authContext.login(email, password)` on submit
- Displays error messages from API or validation in an ARIA live region
- Clears errors when user modifies input fields
- Redirects to Dashboard on successful login
- Disables submit button and shows spinner during request

### ProtectedRoute (`frontend/src/components/ProtectedRoute.tsx`)

```typescript
interface ProtectedRouteProps {
  children: React.ReactNode;
}
```

**Behavior**:
- Reads `isAuthenticated` and `isLoading` from AuthContext
- If `isLoading`: renders a loading spinner (non-interactive)
- If not authenticated: redirects to `/login` via `<Navigate>`
- If authenticated: renders `children`

### Dashboard (`frontend/src/pages/Dashboard.tsx`)

```typescript
interface DashboardProps {}  // No props - uses AuthContext
```

**Behavior**:
- Displays header with welcome message including user identifier
- Renders logout button in header (visible without scrolling on 320px+ viewports)
- Embeds the existing Kanban board component below the header
- Calls `authContext.logout()` on logout button click

### Auth API Client (`frontend/src/utils/authApi.ts`)

```typescript
interface LoginCredentials {
  email: string;
  password: string;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

interface ApiError {
  message: string;
}

function login(credentials: LoginCredentials): Promise<TokenResponse>;
```

**Design Decisions**:
- Uses the native `fetch` API (no Axios) to align with existing project patterns
- Implements a 10-second timeout via `AbortController`
- Returns structured errors for 401, 422, network failures, and timeouts
- Does not handle token storage — that responsibility belongs to AuthContext/tokenStorage

### Token Storage (`frontend/src/utils/tokenStorage.ts`)

```typescript
const STORAGE_KEYS = {
  ACCESS_TOKEN: 'minikanban_access_token',
  REFRESH_TOKEN: 'minikanban_refresh_token',
} as const;

function getAccessToken(): string | null;
function getRefreshToken(): string | null;
function setTokens(accessToken: string, refreshToken: string): void;
function clearTokens(): void;
function isTokenValid(token: string): boolean;
function decodeToken(token: string): JwtPayload | null;

interface JwtPayload {
  sub: string;
  exp: number;
  [key: string]: unknown;
}
```

**Design Decisions**:
- JWT decoding is done client-side by base64-decoding the payload segment (no library needed for decode-only)
- Validation checks: token is well-formed (3 dot-separated parts), payload is valid JSON, `exp` claim exists and is in the future
- No signature verification on the client (that's the backend's job)

## Data Models

### JWT Token Payload (client-side decode)

```typescript
interface JwtPayload {
  sub: string;       // User ID (from backend: str(user.id))
  exp: number;       // Expiration timestamp (Unix seconds)
  type?: string;     // "refresh" for refresh tokens (not used client-side)
  [key: string]: unknown;
}
```

### Auth State Model

```typescript
interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
}
```

### Backend Response Models (from existing API)

```typescript
// Success response from POST /api/auth/login
interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
}

// Error response (401, 422, 500)
interface ErrorResponse {
  detail: string | ValidationError[];
}

interface ValidationError {
  loc: (string | number)[];
  msg: string;
  type: string;
}
```

### File Structure

```
frontend/src/
├── index.tsx                    # Entry point (replaces index.js)
├── index.css                    # Global styles (adds Tailwind directives)
├── App.tsx                      # Root: AuthProvider + Router
├── App.js                       # Existing Kanban board (unchanged, imported as component)
├── components/
│   └── ProtectedRoute.tsx       # Route guard component
├── context/
│   └── AuthContext.tsx          # Auth state provider + hook
├── pages/
│   ├── LoginPage.tsx            # Login form page
│   └── Dashboard.tsx            # Protected dashboard page
└── utils/
    ├── authApi.ts               # API client for auth endpoints
    └── tokenStorage.ts          # localStorage token management
```

**Configuration files added to `frontend/`:**
- `tsconfig.json` — TypeScript config (strict mode, allowJs, react-jsx)
- `tailwind.config.js` — Tailwind content paths
- `postcss.config.js` — PostCSS plugins (tailwindcss, autoprefixer)


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Token storage round-trip

*For any* pair of valid token strings (access_token, refresh_token), storing them via `tokenStorage.setTokens()` and then retrieving them via `tokenStorage.getAccessToken()` and `tokenStorage.getRefreshToken()` SHALL produce the original token strings unchanged.

**Validates: Requirements 2.2, 3.1**

### Property 2: Empty/whitespace input validation rejection

*For any* form state where the email field or the password field consists entirely of whitespace characters (including the empty string), the login form validation SHALL prevent submission and return a validation error indicating the empty field, without invoking the API client.

**Validates: Requirements 1.5**

### Property 3: Token expiration validation

*For any* syntactically valid JWT string whose decoded payload contains an `exp` claim, `tokenStorage.isTokenValid()` SHALL return `true` if and only if the `exp` value represents a future Unix timestamp (greater than the current time).

**Validates: Requirements 3.2**

### Property 4: Malformed JWT rejection

*For any* string that is not a well-formed JWT (does not have exactly 3 dot-separated base64url segments, or whose payload segment does not decode to valid JSON containing an `exp` number field), `tokenStorage.decodeToken()` SHALL return `null` and `tokenStorage.isTokenValid()` SHALL return `false`.

**Validates: Requirements 3.6**

### Property 5: API error response parsing

*For any* HTTP error response with a JSON body containing a `detail` field (string or array of validation errors), the `authApi` error handling SHALL extract and return a human-readable error message string that preserves the substantive content of the `detail` field.

**Validates: Requirements 2.3, 2.5**

### Property 6: Logout clears all auth state

*For any* authenticated state (any combination of valid user object, access token, and refresh token stored in both memory and localStorage), invoking `logout()` SHALL result in: both localStorage keys removed, `isAuthenticated` set to false, and `user` set to null.

**Validates: Requirements 3.3, 7.1**

### Property 7: Input modification clears error display

*For any* login form state where an error message is currently displayed, modifying the value of either the email input or the password input (via any input method) SHALL result in the error message being cleared from the display.

**Validates: Requirements 6.3**

### Property 8: Unauthenticated requests exclude authorization headers

*For any* outgoing HTTP request made while the AuthContext is in an unauthenticated state (no valid token), the request SHALL NOT include an `Authorization` header.

**Validates: Requirements 7.3**

## Error Handling

### API Error Responses

| Status Code | Source | Handling |
|-------------|--------|----------|
| 401 | Invalid credentials | Extract `detail` string, display in Error_Display |
| 422 | Validation failure | Extract validation errors from `detail` array, format as readable message |
| 500 | Server error | Display generic "Something went wrong" message |
| Network error | Connection failure | Display "Unable to reach the server. Please try again later." |
| Timeout (10s) | No response | Abort request, display "Request timed out. Please try again." |

### Token Errors

| Scenario | Handling |
|----------|----------|
| Malformed JWT in localStorage | Clear both tokens, set unauthenticated state |
| Expired token on app init | Clear both tokens, set unauthenticated state |
| Only one token present | Clear remaining token, set unauthenticated state |
| localStorage write failure | Proceed with in-memory state only (best effort) |
| localStorage read failure | Treat as unauthenticated |

### Error Display Behavior

- Error messages rendered inline on LoginPage in a red-themed container
- ARIA `role="alert"` ensures screen reader announcement
- Errors persist until: user modifies an input field, or a new submission occurs
- During submission: button disabled, spinner shown, no error displayed
- On timeout: button re-enabled, spinner hidden, timeout error shown

### Resilience Patterns

- **Timeout**: All API calls use `AbortController` with 10-second deadline
- **Graceful degradation**: If token removal fails during logout, memory state is still cleared and redirect occurs
- **Defense in depth**: Token validation on both app init and route evaluation

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests cover specific scenarios, edge cases, and component rendering:

**LoginPage:**
- Renders email input, password input, and submit button with correct attributes
- Centers form with correct Tailwind classes
- Labels associated with inputs via htmlFor/id
- Submit button disabled and spinner shown during request
- Redirects to Dashboard on successful login

**ProtectedRoute:**
- Redirects unauthenticated users to /login
- Renders children when authenticated
- Shows loading indicator while verifying token
- Redirects when token expires during session

**Dashboard:**
- Renders Kanban board content
- Shows logout button visible on 320px viewports
- Redirects to login when accessed without valid token

**AuthContext:**
- Handles partial token state (one token missing) by clearing
- Handles localStorage failures gracefully

**authApi:**
- Sends correct request body format to /api/auth/login
- Returns structured error for network failures
- Aborts and returns timeout error after 10 seconds

### Property-Based Tests

Property tests verify universal correctness properties using [fast-check](https://github.com/dubzzz/fast-check) (JavaScript PBT library for TypeScript projects).

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with property reference from design document

**Tests:**

| Property | Test Description | Tag |
|----------|-----------------|-----|
| Property 1 | Generate random token string pairs, store and retrieve, assert equality | Feature: user-authentication-ui, Property 1: Token storage round-trip |
| Property 2 | Generate whitespace-only strings for email/password, assert validation rejects | Feature: user-authentication-ui, Property 2: Empty/whitespace input validation rejection |
| Property 3 | Generate JWTs with random exp values (past/future), assert validation matches exp > now | Feature: user-authentication-ui, Property 3: Token expiration validation |
| Property 4 | Generate random non-JWT strings (missing dots, invalid base64, missing exp), assert rejection | Feature: user-authentication-ui, Property 4: Malformed JWT rejection |
| Property 5 | Generate random error response bodies with detail fields, assert extracted message preserves content | Feature: user-authentication-ui, Property 5: API error response parsing |
| Property 6 | Generate random auth states, invoke logout, assert all storage cleared and state reset | Feature: user-authentication-ui, Property 6: Logout clears all auth state |
| Property 7 | Generate random error states and input changes, assert error clears on modification | Feature: user-authentication-ui, Property 7: Input modification clears error display |
| Property 8 | Generate random request scenarios in unauthenticated state, assert no Authorization header | Feature: user-authentication-ui, Property 8: Unauthenticated requests exclude authorization headers |

### Integration Tests

- Full login flow: submit credentials → receive tokens → redirect to Dashboard
- Full logout flow: click logout → tokens cleared → redirect to Login
- Protected route enforcement end-to-end
- Build verification: `npm run build` completes without errors

### Test Dependencies

```json
{
  "devDependencies": {
    "@testing-library/react": "^14.x",
    "@testing-library/jest-dom": "^6.x",
    "@testing-library/user-event": "^14.x",
    "fast-check": "^3.x",
    "@types/jest": "^29.x"
  }
}
```
