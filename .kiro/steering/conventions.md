# MiniKanban - Coding Conventions

## Python (Backend)

### Style
- Follow PEP 8. Max line length: 88 (Black formatter default).
- Use type hints on all function signatures.
- Prefer `from __future__ import annotations` for forward references.

### Naming
- Files/modules: `snake_case.py`
- Classes: `PascalCase`
- Functions/variables: `snake_case`
- Constants: `UPPER_SNAKE_CASE`

### Patterns
- One model per file in `models/`.
- One router per resource in `routers/`. Prefix with `/api/<resource>`.
- Schemas: separate `Create`, `Update`, and `Response` classes per resource.
- Use `Depends()` for DB sessions and auth dependencies.
- Raise `HTTPException` for error responses; don't return raw dicts with status codes.

### Imports
- Group: stdlib → third-party → local (relative).
- Use relative imports within the `app` package (e.g., `from ..database import get_db`).

## JavaScript/React (Frontend)

### Style
- Functional components only (no class components).
- Use hooks (`useState`, `useEffect`, `useCallback`, `useContext`).
- One component per file. File name matches component name.

### Naming
- Components/files: `PascalCase.js`
- Utility files: `camelCase.js`
- CSS classes: `kebab-case`
- Constants: `UPPER_SNAKE_CASE`

### Patterns
- Keep API calls in utility functions or custom hooks, not inline in components.
- Use environment variables via `process.env.REACT_APP_*`.
- Prop-drill sparingly; prefer Context for cross-cutting state (auth, theme).

## General

- Pin dependency versions in `requirements.txt` and `package.json`.
- Never commit `.env` files with real credentials (dev defaults only).
- Keep Docker images small; use Alpine variants where possible.
- Write meaningful commit messages: `<type>: <short description>` (e.g., `feat: add user authentication`).
