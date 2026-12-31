# Requirements: Task card background orange

## Summary
Change the background color of the task cards on the board (`.card` in `frontend/src/index.css`) from white to orange.

## Functional Requirements
- Every task card in the To Do, In Progress and Done columns has an orange background.
- The card description text stays readable on orange.
- Nothing else changes: columns, page background, buttons, add-task form, login page.

## Assumptions
- "Card" means the board task card (`.card`). The login form card (a white Tailwind card) is not changed.
- "Orange" means the CSS named color `orange`, `#ffa500` (`rgb(255, 165, 0)`). No shade was given. It is a one-line change if another shade is wanted.
- The existing description color `#666` has about 2:1 contrast on orange, so the description color becomes `#333` (the body text color). This is the only other change.

## Non-Functional Requirements
- Edit the existing CSS rule. No new file, dependency or inline style.

## Acceptance Criteria
1. Each `.card` on the board has computed `background-color` `rgb(255, 165, 0)`.
2. The same holds for cards in all three columns, including after a card is moved.
3. The description text inside a card has computed `color` `rgb(51, 51, 51)`.
4. The card title, description, and the Move Forward, Move Back and Delete buttons stay visible and keep their colors (blue and red buttons unchanged).
5. The column background (`rgb(232, 236, 241)`) and page background (`rgb(245, 247, 250)`) are unchanged.
6. The login page is unchanged.
7. Existing e2e tests in `e2e/tests/` still pass.
8. `cd frontend && npm run build` succeeds.

## Out of Scope
- Theming, dark mode, per-status card colors, CSS variables.
- Changing button, column or page colors.
- Converting `KanbanBoard.js` to TypeScript.
