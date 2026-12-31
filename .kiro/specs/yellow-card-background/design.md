# Design: Yellow card background

## Overview
A one-line CSS change. The board is styled by `frontend/src/index.css`, and each card is `<div className="card">` rendered in `KanbanBoard.js`. The `.card` rule sets `background: white`. Changing that value to `#ffeb3b` colors every card. No component, API or backend change is needed.

## Decisions
- Stack: existing CRA + plain CSS in `index.css` (the board does not use Tailwind). No new dependency.
- Edit the existing `.card` rule rather than adding an override or inline style, so there is one source of truth.
- Color `#ffeb3b` is a literal, matching the file's existing style (literal hex values, no CSS variables). Introducing variables would be unrequested refactoring.
- Keep `.card p` color `#666`: contrast on `#ffeb3b` is about 4.7:1, which meets 4.5:1. The `h3` is default dark text.

## Files to change
- `frontend/src/index.css`: in `.card`, change `background: white;` to `background: #ffeb3b;`.
- `e2e/tests/board.spec.ts`: add a test for the card color.

## Error handling and validation
No inputs, no failure paths. A wrong or missing CSS value falls back to no background (transparent), which the Playwright test would catch.

## Tests
Unit: none. The repo has no frontend unit tests, and the change is not backend logic.

Playwright (`e2e/tests/board.spec.ts`), reusing `addTask`, `boardColumn`, `taskCard`, `uniqueTitle`:
1. "card has a yellow background": add a task, then `await expect(taskCard(todo, title)).toHaveCSS('background-color', 'rgb(255, 235, 59)')`. Also assert `boardColumn(page, 'To Do')` has `rgb(232, 236, 241)`.
2. "card stays yellow after moving": move the card forward to In Progress and Done, asserting the same color in each column. Assert the Move Forward button keeps `rgb(52, 152, 219)` while in To Do.

Note: `addTask` expects POST /api/tasks to return 201. product.md lists a known gap where creation may 500 because of `owner_id`. If that still fails, the tests fail on that precondition. Report it; do not fix it in this change.

Verification: `cd frontend && npm run build`, then `cd e2e && npx playwright test`.

## Edge cases
- Empty description: card still yellow (same element).
- Hover: `.card` has no hover rule, so nothing else overrides the color.
