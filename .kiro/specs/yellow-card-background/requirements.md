# Requirements: Yellow card background

## Summary
Task cards on the board currently have a white background (`.card` in `frontend/src/index.css`). Change the card background to yellow.

## Assumptions
- "Card" means the task card on the board (`.card`), not the columns, login page or dashboard shell.
- "Yellow" is `#ffeb3b` (Material yellow 500). Not given in the request; chosen because the existing card text (`#666` description, default dark heading) keeps contrast of about 4.7:1 or better on it.
- Applies to cards in all three columns, regardless of status.
- Action button colors (blue, red delete) and the column background are unchanged.

## Functional Requirements
1. Every task card on the board renders with background color `#ffeb3b`.
2. No other element's styling changes.

## Non-Functional Requirements
- Text on the card (title, description) remains readable (contrast of at least 4.5:1 for the description text).

## Acceptance Criteria
1. A card in To Do has computed `background-color` `rgb(255, 235, 59)`.
2. A card moved to In Progress, and then Done, still has computed `background-color` `rgb(255, 235, 59)`.
3. The column (`.column`) computed `background-color` is still `rgb(232, 236, 241)`.
4. The "Move Forward" button computed `background-color` is still `rgb(52, 152, 219)`, and "Delete" is still `rgb(231, 76, 60)`.
5. `cd frontend && npm run build` succeeds.
6. Existing Playwright tests still pass.

## Out of Scope
- Per-status or user-selectable card colors.
- Theming, CSS variables, dark mode.
- Fixing the task creation 500 (owner_id) noted in product.md, converting `KanbanBoard.js`, any backend change.
