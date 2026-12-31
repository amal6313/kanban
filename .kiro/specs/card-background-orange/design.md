# Design: Task card background orange

## Overview
The board is plain JS (`KanbanBoard.js`) styled by classes in `frontend/src/index.css`. Each task renders as `<div className="card">`. The `.card` rule sets `background: white`. The change edits that CSS rule only. Stack stays: CRA, plain CSS for the board. No Tailwind, no new dependency, no backend change.

## Decision
Two options: edit `.card` in `index.css` (matches how the board is styled per `tech.md`), or add Tailwind classes in `KanbanBoard.js`. Choose the CSS edit: the board uses `index.css`, and it keeps the JS file untouched. Use the hex `#ffa500` for consistency with other hex colors in the file.

## Files to change
- `frontend/src/index.css`
  - `.card`: `background: white;` becomes `background: #ffa500;`.
  - `.card p`: `color: #666;` becomes `color: #333;` (readability on orange).
- `e2e/tests/board.spec.ts`: add one test (below).

No other files change. `.card-actions button` colors are untouched.

## Error handling and validation
No external input, no failure paths. A bad CSS value would not break the build, so the Playwright computed-style test is the guard.

## Edge cases
- Cards in all columns share the `.card` class, so the color applies after moves and refetches.
- The empty-description case renders no `<p>`, so the description color rule does not matter.
- The login form card is not `.card`, so it is not affected.

## Testing
- Unit tests: none. The repo has no frontend unit tests, and backend tests are unrelated.
- Playwright, `e2e/tests/board.spec.ts`: new test "task cards have an orange background". Add a task with a description via `addTask` and a `uniqueTitle`. Find it with `taskCard(boardColumn(page, 'To Do'), title)`. Assert `toHaveCSS('background-color', 'rgb(255, 165, 0)')` on the card and `toHaveCSS('color', 'rgb(51, 51, 51)')` on the description text. Move the card forward with the "Move Forward" button and assert the card in the In Progress column has the same background. Use web-first assertions, no sleeps.
- Run `npx playwright test` in `e2e/` and `npm run build` in `frontend/`.
