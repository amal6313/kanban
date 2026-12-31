---
inclusion: always
---

# MiniKanban: Project Structure

```
minikanban/
├── docker-compose.yml          # db, backend, frontend
├── .env.example                # variable names only; copy to .env (git-ignored)
├── .devcontainer/              # dev container: app + PostgreSQL
├── .github/workflows/tests.yml # unit + Playwright tests with PostgreSQL
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt            # pinned runtime dependencies
│   ├── requirements-dev.txt        # adds pytest
│   ├── tests/                      # pytest unit tests
│   └── app/
│       ├── main.py                 # FastAPI app, CORS, exception handlers, router registration
│       ├── database.py             # engine, SessionLocal, Base, get_db
│       ├── exceptions.py           # AppException
│       ├── seed.py                 # seeds the default dev login on startup
│       ├── auth/utils.py           # password hashing, JWT create/verify, authenticate_user
│       ├── models/                 # SQLAlchemy models (task.py, user.py), exported in __init__.py
│       ├── routers/                # auth.py, tasks.py
│       └── schemas/                # auth.py, error.py, task.py, exported in __init__.py
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── index.js, index.tsx     # entry points (CRA uses index.js)
│       ├── App.tsx                 # router: /login and protected /
│       ├── KanbanBoard.js          # the board (plain JS, styled by index.css)
│       ├── index.css               # Tailwind directives + board styles
│       ├── components/ProtectedRoute.tsx
│       ├── context/AuthContext.tsx
│       ├── pages/                  # LoginPage.tsx, Dashboard.tsx
│       └── utils/                  # authApi.ts, tokenStorage.ts
├── e2e/                        # Playwright: playwright.config.ts, support/, tests/
└── .kiro/                      # steering, agents, hooks, skills, specs, workflows, settings
```

## Where new files go

- **Model:** `backend/app/models/<name>.py`, export it in `models/__init__.py`.
- **Schemas:** `backend/app/schemas/<name>.py`, export them in `schemas/__init__.py`.
- **Router:** `backend/app/routers/<name>.py`, register it in `main.py` with `app.include_router`.
- **Backend unit test:** `backend/tests/test_<module>.py`.
- **React page or component:** `frontend/src/pages/<Name>.tsx` or `frontend/src/components/<Name>.tsx`. New frontend files are TypeScript.
- **API helper or hook:** `frontend/src/utils/`.
- **Playwright test:** `e2e/tests/<area>.spec.ts`. Shared helpers go in `e2e/support/`.
- **Spec:** `.kiro/specs/<ticket-id or short-name>/`.
