# Requirements Document

## Introduction

This feature adds a User Authentication UI to the MiniKanban frontend application. It includes a login page, a protected dashboard page, authentication token management, protected route enforcement, error handling, and logout functionality. The implementation uses React 18 with TypeScript and Tailwind CSS, integrating with the existing backend JWT authentication endpoints (`POST /api/auth/login`, `POST /api/auth/register`).

## Glossary

- **Login_Page**: The page component that renders the login form with email and password fields and handles user authentication submission.
- **Dashboard_Page**: The protected page component displayed after successful authentication, showing a welcome message and the Kanban board.
- **Auth_Context**: A React Context provider that manages authentication state (token, user info, login/logout functions) across the application.
- **Auth_Token_Store**: The localStorage-based mechanism for persisting JWT access and refresh tokens between browser sessions.
- **Protected_Route**: A route wrapper component that redirects unauthenticated users to the Login_Page.
- **Auth_API_Client**: The utility module responsible for making HTTP requests to the backend authentication endpoints.
- **Error_Display**: The inline UI component on the Login_Page that shows authentication error messages to the user.

## Requirements

### Requirement 1: Login Page Rendering

**User Story:** As a user, I want to see a login form when I visit the application unauthenticated, so that I can provide my credentials to access the system.

#### Acceptance Criteria

1. WHEN an unauthenticated user navigates to the login route, THE Login_Page SHALL render an email input field with a maximum length of 254 characters, a password input field with a maximum length of 128 characters, and a submit button with the visible label "Log In".
2. THE Login_Page SHALL center the login form both horizontally and vertically within the viewport using Tailwind CSS utility classes, constraining the form width to a maximum of 400px.
3. THE Login_Page SHALL mark the email input as type "email" and the password input as type "password" so that the browser applies native format validation and input masking respectively.
4. THE Login_Page SHALL associate a visible `<label>` element with each input field using matching `htmlFor` and `id` attributes, displaying "Email" for the email input and "Password" for the password input.
5. IF the user submits the form while either the email field or the password field is empty, THEN THE Login_Page SHALL prevent submission and display an inline validation message indicating which field is required, without making a network request.

### Requirement 2: Login API Integration

**User Story:** As a user, I want to submit my credentials and authenticate against the backend, so that I can access protected features.

#### Acceptance Criteria

1. WHEN the user submits the login form with an email and password, THE Auth_API_Client SHALL send a POST request to `/api/auth/login` with the email and password in the JSON body, using a request timeout of 10 seconds.
2. WHEN the backend returns a 200 status code with a JSON body containing `access_token` and `refresh_token`, THE Auth_Context SHALL store both tokens in browser localStorage and update the authenticated state to true.
3. WHEN the backend returns a 401 status code, THE Auth_API_Client SHALL extract the error message from the `detail` field of the JSON response body and pass it to the Login_Page for display.
4. IF a network error or request timeout occurs during the login request, THEN THE Auth_API_Client SHALL return an error message indicating the connection failure to the Login_Page for display.
5. WHEN the backend returns a 422 status code due to input validation failure, THE Auth_API_Client SHALL extract the validation error details from the response body and pass them to the Login_Page for display.

### Requirement 3: Authentication Token Storage

**User Story:** As a user, I want my authentication tokens persisted in the browser, so that I remain logged in when I refresh the page or return later.

#### Acceptance Criteria

1. WHEN the backend returns a successful authentication response containing an access_token and a refresh_token, THE Auth_Token_Store SHALL persist the access_token and refresh_token to localStorage under the keys specified in criterion 4.
2. WHEN the application initializes and both token keys exist in localStorage, THE Auth_Context SHALL decode the access_token without server verification and restore the authenticated state only IF the token's `exp` claim is in the future; otherwise THE Auth_Context SHALL treat the session as unauthenticated and remove both tokens from localStorage.
3. WHEN the user logs out, THE Auth_Token_Store SHALL remove both tokens from localStorage and THE Auth_Context SHALL transition to the unauthenticated state.
4. THE Auth_Token_Store SHALL use the keys `minikanban_access_token` and `minikanban_refresh_token` for storage.
5. IF only one of the two token keys exists in localStorage at application initialization, THEN THE Auth_Context SHALL treat the session as unauthenticated and remove the remaining key from localStorage.
6. IF the stored access_token cannot be decoded as a valid JWT (malformed or missing `exp` claim), THEN THE Auth_Context SHALL treat the session as unauthenticated and remove both tokens from localStorage.

### Requirement 4: Protected Routes

**User Story:** As a product owner, I want unauthenticated users redirected to the login page, so that protected content is only accessible to logged-in users.

#### Acceptance Criteria

1. WHEN a user without a stored authentication token, or with an expired or invalid token, attempts to access a protected route, THE Protected_Route SHALL redirect the user to the Login_Page without rendering the protected child component.
2. WHILE the user holds a valid, non-expired authentication token, THE Protected_Route SHALL render the protected child component.
3. WHEN the user logs out from a protected page, THE Protected_Route SHALL clear the stored authentication token and redirect the user to the Login_Page.
4. THE Dashboard_Page SHALL be wrapped by the Protected_Route component.
5. WHILE the Protected_Route is verifying the authentication token, THE Protected_Route SHALL render a non-interactive loading indicator and SHALL NOT render the protected child component or redirect to the Login_Page.
6. IF the authentication token expires or becomes invalid while the user is on a protected page, THEN THE Protected_Route SHALL redirect the user to the Login_Page on the next route evaluation or API interaction that detects the invalid token.

### Requirement 5: Dashboard Page

**User Story:** As an authenticated user, I want to see a dashboard with a welcome message after logging in, so that I know my login was successful and can access the Kanban board.

#### Acceptance Criteria

1. WHEN the user successfully logs in (receives a valid token response from the login endpoint), THE Login_Page SHALL redirect the user to the Dashboard_Page within 2 seconds.
2. THE Dashboard_Page SHALL display a welcome message that includes the logged-in user's identifier (email or username) confirming their authenticated session.
3. THE Dashboard_Page SHALL render the existing Kanban board content (task columns and task cards) below the welcome message.
4. THE Dashboard_Page SHALL include a logout button in the page header, positioned so it is visible without scrolling on viewports 320px wide or larger.
5. WHEN the user clicks the logout button, THE Dashboard_Page SHALL clear the stored authentication token and redirect the user to the Login_Page within 2 seconds.
6. IF a user navigates to the Dashboard_Page without a valid authentication token, THEN THE Dashboard_Page SHALL redirect the user to the Login_Page without displaying dashboard content.
7. IF the stored authentication token is expired or invalid when the Dashboard_Page loads, THEN THE Dashboard_Page SHALL redirect the user to the Login_Page and clear the invalid token from storage.

### Requirement 6: Error Handling

**User Story:** As a user, I want to see clear error messages when login fails, so that I understand what went wrong and can try again.

#### Acceptance Criteria

1. WHEN the login request returns an error response from the backend, THE Error_Display SHALL render the error message text from the response body on the Login_Page without navigating away, and the message SHALL remain visible until the user modifies a form field or submits again.
2. IF the login request fails due to a network error or the backend is unreachable, THEN THE Error_Display SHALL render an error message indicating that the server could not be reached and the user should try again later.
3. WHEN the user changes the value of the email or password input field (via typing, pasting, or autofill) after an error is displayed, THE Error_Display SHALL clear the previously shown error message.
4. THE Error_Display SHALL render error messages using a red color scheme and with an ARIA live region (role="alert") so that screen readers announce the message automatically.
5. WHILE a login request is in progress, THE Login_Page SHALL disable the submit button and display a visible loading indicator adjacent to the submit button.
6. IF the login request does not receive a response within 10 seconds, THEN THE Login_Page SHALL abort the request, re-enable the submit button, hide the loading indicator, and THE Error_Display SHALL show an error message indicating the request timed out.

### Requirement 7: Logout Functionality

**User Story:** As an authenticated user, I want to log out of the application, so that my session is terminated and my credentials are no longer stored.

#### Acceptance Criteria

1. WHEN the user clicks the logout button, THE Auth_Context SHALL clear the authenticated user state and remove all stored tokens (access token and refresh token) from the Auth_Token_Store.
2. WHEN the Auth_Context has cleared the authenticated state and removed tokens, THE application SHALL redirect the user to the Login_Page within 1 second.
3. WHILE the user is unauthenticated, THE Auth_API_Client SHALL exclude authorization headers from all outgoing requests until a new successful login occurs.
4. IF the user navigates to a protected route after logout, THEN THE application SHALL redirect the user to the Login_Page without rendering the protected content.
5. IF token removal from the Auth_Token_Store fails, THEN THE Auth_Context SHALL still clear the authenticated state in memory and redirect the user to the Login_Page.

### Requirement 8: TypeScript and Tailwind CSS Setup

**User Story:** As a developer, I want TypeScript and Tailwind CSS configured in the frontend project, so that the authentication UI benefits from type safety and utility-first styling.

#### Acceptance Criteria

1. THE frontend project SHALL include TypeScript as a development dependency with a `tsconfig.json` that enables strict mode, targets ES2015 or later, includes JSX support set to `react-jsx`, and allows existing `.js` files to coexist via the `allowJs` compiler option.
2. THE frontend project SHALL include Tailwind CSS configured with a `tailwind.config.js` file whose `content` array includes all `.tsx` and `.js` component paths, and a `postcss.config.js` file that registers the `tailwindcss` and `autoprefixer` plugins.
3. THE Login_Page and Dashboard_Page components SHALL be implemented as `.tsx` files where all component props are defined using TypeScript interfaces, no `any` type is used, and function return types are explicitly annotated.
4. THE Tailwind CSS directives (`@tailwind base`, `@tailwind components`, `@tailwind utilities`) SHALL be included in the global CSS entry point to enable utility class usage throughout the application.
5. WHEN the frontend project is built using the existing build script, THE build process SHALL complete without TypeScript compilation errors and produce a functional output bundle that includes both existing `.js` components and new `.tsx` components.
