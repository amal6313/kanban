# Implementation Plan: User Authentication UI

## Overview

This plan implements the frontend authentication system for MiniKanban using React 18 with TypeScript and Tailwind CSS. The implementation progresses from project configuration through utility modules, context/state management, page components, routing integration, and testing. Each step builds incrementally on the previous, ensuring no orphaned code.

## Tasks

- [x] 1. Set up TypeScript and Tailwind CSS configuration
  - [x] 1.1 Configure TypeScript in the frontend project
    - Install `typescript` and `@types/react` and `@types/react-dom` as dev dependencies
    - Create `tsconfig.json` with strict mode, `react-jsx` JSX setting, `allowJs: true`, target ES2015+
    - Ensure existing `.js` files continue to work alongside new `.tsx` files
    - _Requirements: 8.1, 8.5_

  - [x] 1.2 Configure Tailwind CSS and PostCSS
    - Install `tailwindcss`, `postcss`, and `autoprefixer` as dev dependencies
    - Create `tailwind.config.js` with `content` array including `./src/**/*.{js,tsx}`
    - Create `postcss.config.js` registering `tailwindcss` and `autoprefixer` plugins
    - Add Tailwind directives (`@tailwind base; @tailwind components; @tailwind utilities;`) to `frontend/src/index.css`
    - _Requirements: 8.2, 8.4_

  - [x] 1.3 Create the TypeScript entry point
    - Create `frontend/src/index.tsx` that replaces `index.js` as the entry point
    - Import `index.css` for global styles
    - Render the root App component into `#root`
    - _Requirements: 8.1, 8.5_

- [x] 2. Implement token storage utility
  - [x] 2.1 Create `frontend/src/utils/tokenStorage.ts`
    - Implement `STORAGE_KEYS` constant with `minikanban_access_token` and `minikanban_refresh_token` keys
    - Implement `getAccessToken()`, `getRefreshToken()`, `setTokens()`, `clearTokens()` functions
    - Implement `decodeToken()` that base64-decodes the JWT payload segment and returns `JwtPayload | null`
    - Implement `isTokenValid()` that checks token is well-formed (3 dot-separated parts), payload is valid JSON, and `exp` is in the future
    - Define `JwtPayload` interface with `sub: string`, `exp: number`, and index signature
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6_

  - [ ]* 2.2 Write property test for token storage round-trip
    - **Property 1: Token storage round-trip**
    - **Validates: Requirements 2.2, 3.1**

  - [ ]* 2.3 Write property test for token expiration validation
    - **Property 3: Token expiration validation**
    - **Validates: Requirements 3.2**

  - [ ]* 2.4 Write property test for malformed JWT rejection
    - **Property 4: Malformed JWT rejection**
    - **Validates: Requirements 3.6**

- [x] 3. Implement auth API client utility
  - [x] 3.1 Create `frontend/src/utils/authApi.ts`
    - Define `LoginCredentials`, `TokenResponse`, and `ApiError` interfaces
    - Implement `login(credentials)` function that sends POST to `/api/auth/login`
    - Use native `fetch` API with `AbortController` for 10-second timeout
    - Handle 401 (extract `detail` string), 422 (extract validation errors), 500 (generic message), network errors, and timeouts
    - Return structured error messages for all failure cases
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 6.2, 6.6_

  - [ ]* 3.2 Write property test for API error response parsing
    - **Property 5: API error response parsing**
    - **Validates: Requirements 2.3, 2.5**

- [x] 4. Implement Auth Context provider
  - [x] 4.1 Create `frontend/src/context/AuthContext.tsx`
    - Define `AuthUser`, `AuthContextValue`, `LoginResult`, and `AuthState` interfaces
    - Implement `AuthProvider` component that manages auth state
    - On mount: read tokens from localStorage, decode access token, validate expiration, set initial state
    - Handle partial token state (one token missing) by clearing both
    - Handle malformed tokens by clearing and setting unauthenticated
    - Implement `login()` function that calls `authApi.login()`, stores tokens on success, decodes user info
    - Implement `logout()` function that clears tokens from storage and resets state
    - Export `useAuth()` hook for consuming context
    - _Requirements: 3.2, 3.3, 3.5, 3.6, 7.1, 7.5_

  - [ ]* 4.2 Write property test for logout clearing all auth state
    - **Property 6: Logout clears all auth state**
    - **Validates: Requirements 3.3, 7.1**

- [ ] 5. Checkpoint - Ensure utilities and context build correctly
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement Login Page component
  - [x] 6.1 Create `frontend/src/pages/LoginPage.tsx`
    - Render centered form (max-width 400px) with email and password fields and "Log In" button
    - Apply Tailwind CSS classes for centering and styling
    - Associate `<label>` elements with inputs via `htmlFor`/`id` attributes
    - Set email input `type="email"` (maxLength 254) and password input `type="password"` (maxLength 128)
    - Implement client-side validation: prevent submission if email or password is empty/whitespace
    - Display inline validation errors for empty fields without making network requests
    - Call `authContext.login()` on valid submission
    - Display API errors in a red-themed container with `role="alert"` ARIA attribute
    - Clear error messages when user modifies email or password input
    - Disable submit button and show loading spinner during request
    - Redirect to Dashboard on successful login using React Router `useNavigate`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 5.1, 6.1, 6.3, 6.4, 6.5, 6.6_

  - [ ]* 6.2 Write property test for empty/whitespace input validation rejection
    - **Property 2: Empty/whitespace input validation rejection**
    - **Validates: Requirements 1.5**

  - [ ]* 6.3 Write property test for input modification clears error display
    - **Property 7: Input modification clears error display**
    - **Validates: Requirements 6.3**

- [x] 7. Implement Protected Route component
  - [x] 7.1 Create `frontend/src/components/ProtectedRoute.tsx`
    - Define `ProtectedRouteProps` interface with `children: React.ReactNode`
    - Read `isAuthenticated` and `isLoading` from `useAuth()` hook
    - If `isLoading`: render a loading spinner (non-interactive)
    - If not authenticated: redirect to `/login` via `<Navigate>`
    - If authenticated: render `children`
    - _Requirements: 4.1, 4.2, 4.5_

- [x] 8. Implement Dashboard Page component
  - [x] 8.1 Create `frontend/src/pages/Dashboard.tsx`
    - Display header with welcome message including user identifier from AuthContext
    - Render logout button in header, visible without scrolling on 320px+ viewports
    - Import and embed the existing Kanban board component (`App.js`) below the header
    - Call `authContext.logout()` on logout button click, redirect to `/login`
    - _Requirements: 5.2, 5.3, 5.4, 5.5_

- [x] 9. Integrate App routing and wire everything together
  - [x] 9.1 Create `frontend/src/App.tsx` as the new root component
    - Install `react-router-dom` as a dependency
    - Wrap app in `AuthProvider` and `BrowserRouter`
    - Define routes: `/login` → `LoginPage`, `/` → `ProtectedRoute` wrapping `Dashboard`
    - Import existing `App.js` as `KanbanBoard` for use in Dashboard
    - _Requirements: 4.4, 5.1, 5.6, 5.7, 7.2, 7.4_

  - [ ]* 9.2 Write property test for unauthenticated requests excluding authorization headers
    - **Property 8: Unauthenticated requests exclude authorization headers**
    - **Validates: Requirements 7.3**

- [ ] 10. Checkpoint - Verify full build and integration
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Add testing infrastructure and remaining tests
  - [ ] 11.1 Install testing dependencies and configure test environment
    - Install `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `fast-check`, and `@types/jest` as dev dependencies
    - Add `"test"` script to `package.json` if not present
    - _Requirements: 8.5_

  - [ ]* 11.2 Write unit tests for LoginPage
    - Test that form renders email input, password input, and submit button with correct attributes
    - Test form centering and label/input associations
    - Test submit button disabled and spinner shown during request
    - Test redirect to Dashboard on successful login
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 6.5_

  - [ ]* 11.3 Write unit tests for ProtectedRoute
    - Test redirect for unauthenticated users to `/login`
    - Test rendering children when authenticated
    - Test loading indicator shown while verifying token
    - _Requirements: 4.1, 4.2, 4.5_

  - [ ]* 11.4 Write unit tests for Dashboard
    - Test welcome message with user identifier
    - Test logout button visibility on 320px viewports
    - Test Kanban board content rendering
    - _Requirements: 5.2, 5.3, 5.4_

  - [ ]* 11.5 Write unit tests for authApi
    - Test correct request body format sent to `/api/auth/login`
    - Test structured error returned for network failures
    - Test abort and timeout error after 10 seconds
    - _Requirements: 2.1, 2.4, 6.6_

- [ ] 12. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties using fast-check
- Unit tests validate specific examples and edge cases
- The existing `App.js` is imported as a component into the new Dashboard; it is not modified
- TypeScript `allowJs` ensures backward compatibility with the existing JavaScript Kanban board

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3"] },
    { "id": 2, "tasks": ["2.1", "3.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.4", "3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "6.1", "7.1"] },
    { "id": 5, "tasks": ["6.2", "6.3", "8.1"] },
    { "id": 6, "tasks": ["9.1"] },
    { "id": 7, "tasks": ["9.2", "11.1"] },
    { "id": 8, "tasks": ["11.2", "11.3", "11.4", "11.5"] }
  ]
}
```
