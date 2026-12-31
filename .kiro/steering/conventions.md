---
inclusion: always
---

# MiniKanban: Coding Conventions

## Python (backend)

- PEP 8, type hints on function signatures, `from __future__ import annotations` in new modules. No formatter or linter is configured; keep lines near 88 characters.
- Names: `snake_case` files, functions and variables; `PascalCase` classes; `UPPER_SNAKE_CASE` constants.
- One model per file in `models/`, one router per resource in `routers/`, one schema file per resource in `schemas/`. Routes use the prefix `/api/<resource>`.
- Models use SQLAlchemy 2.0 `Mapped[...]` and `mapped_column`.
- Schemas: separate `Create`, `Update` and `Response` classes. Use `model_config = ConfigDict(from_attributes=True)` on response schemas in new code (older schemas still use `class Config`).
- Use `Depends(get_db)` for sessions. Set `response_model` on every route.
- Errors: raise `AppException(message=..., status_code=...)`. Do not return raw dicts with error codes. All errors reach the client as `{message, status, data}`.
- Imports: standard library, third party, then local. Use relative imports inside `app`.
- Never log or return password hashes, tokens or secrets.

## TypeScript / React (frontend)

- Functional components and hooks only. One component per file, file name matches the component.
- New files are TypeScript (`.ts`, `.tsx`). `KanbanBoard.js` is the one plain-JS file. Converting it is a separate change.
- Names: `PascalCase.tsx` components, `camelCase.ts` utilities, `kebab-case` CSS classes, `UPPER_SNAKE_CASE` constants.
- Keep API calls in `utils/`, not inline in components. Read config from `process.env.REACT_APP_*`.
- Use Context for cross-cutting state (auth). Avoid prop drilling beyond two levels.
- The login and dashboard shell use Tailwind classes. The board uses classes from `index.css`.

## Tests

- Backend: pytest in `backend/tests/`. Browser: Playwright in `e2e/tests/`. See `testing.md`.

## General

- Pin dependency versions. Say why when you add one.
- Never commit `.env` or real credentials. Add new variable names to `.env.example`.
- Commit messages: `<type>: <short description>` (`feat`, `fix`, `chore`, `docs`, `test`, `refactor`).
- Keep Docker images small. Prefer Alpine or slim variants.
