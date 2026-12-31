# Requirements: Login page background red

## Summary
Change the background color of the login page (`/login`) from light gray to red.

## Functional Requirements
- The full-viewport container of the login page uses a red background.
- The login form card stays white so the form remains readable.
- No other page (board, dashboard) changes.

## Assumptions
- "Red" means the Tailwind palette color `red-500` (`rgb(239, 68, 68)`). No exact shade was given. It is a one-class change if a different shade is wanted.
- The request typo "th" means "the".
- The inline error alert (`bg-red-50`) sits inside the white card, so it stays visible against the red page.

## Non-Functional Requirements
- Use a Tailwind class, as the login shell already does. No new CSS file or dependency.

## Acceptance Criteria
1. At `/login`, the outermost container of the page has computed `background-color` `rgb(239, 68, 68)`.
2. The container no longer has the class `bg-gray-50`.
3. The login form card keeps a white background (`rgb(255, 255, 255)`).
4. The "Log In" heading, Email and Password fields, and Log In button remain visible and usable. Existing login e2e tests still pass.
5. The board page at `/` has an unchanged background.
6. `cd frontend && npm run build` succeeds.

## Out of Scope
- Theme or dark-mode support, design tokens, color configuration.
- Changing text, button, or error colors.
- Contrast redesign beyond keeping the card white.
