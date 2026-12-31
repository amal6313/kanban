# Design: Login page background red

## Overview
`frontend/src/pages/LoginPage.tsx` renders the page as a root `div` with Tailwind classes `min-h-screen flex items-center justify-center bg-gray-50 px-4`. The change replaces `bg-gray-50` with `bg-red-500`. Stack is unchanged: React 18, Tailwind 3.4 (CRA). Tailwind's default palette includes `red-500`, and `tailwind.config.js` scans `./src/**/*.{js,tsx}`, so no config change is needed.

Alternatives considered: an inline style or a custom CSS class in `index.css` (rejected: the login shell uses Tailwind per conventions), and a custom theme color (rejected: YAGNI). Chosen: the Tailwind utility class.

## Files to change
- `frontend/src/pages/LoginPage.tsx`: root div `bg-gray-50` -> `bg-red-500`. Only this line changes.
- `e2e/tests/auth.spec.ts`: add a test in the `login` describe block.

## Error handling and validation
No new inputs, operations, or failure paths. Behavior of login, validation, and error alerts is unchanged. The existing `bg-red-50` error alert is inside the white card, so it stays legible.

## Edge cases
- The card is `bg-white`, so form text (gray-700/900) keeps its contrast.
- The root div is the only full-height element, so the red fills the viewport with no gray gutters.

## Testing
- Unit tests: none. The repo has no frontend unit test setup (see testing.md), and the change is a class name.
- Playwright (`e2e/tests/auth.spec.ts`, logged-out state already set by the file): new test "login page has a red background". Go to `/login`, locate the heading `Log In`, and assert with `toHaveCSS('background-color', 'rgb(239, 68, 68)')` on the page root container (`page.locator('div.min-h-screen')`). Also assert the form card (`page.locator('form')`) has `rgb(255, 255, 255)`. Use web-first assertions, no sleeps.
- Existing e2e tests (`auth.spec.ts`, `board.spec.ts`) must keep passing. The board background check is covered by the existing board tests loading unchanged.
- Build check: `cd frontend && npm run build`.
