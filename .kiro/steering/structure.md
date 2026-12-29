# MiniKanban - Project Structure

```
demominikanban/
├── .env                        # Root env vars (DB credentials)
├── docker-compose.yml          # Service orchestration
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt        # Python dependencies (pinned)
│   └── app/
│       ├── __init__.py
│       ├── main.py             # FastAPI app, middleware, startup
│       ├── database.py         # SQLAlchemy engine, session, Base
│       ├── models/             # SQLAlchemy ORM models
│       │   ├── __init__.py     # Re-exports all models
│       │   └── task.py
│       ├── routers/            # API route handlers
│       │   ├── __init__.py
│       │   └── tasks.py
│       └── schemas/            # Pydantic request/response schemas
│           ├── __init__.py
│           └── task.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── .env                    # Frontend env vars
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js            # React entry point
        ├── index.css           # Global styles
        └── App.js              # Main app component (board UI)
```

## Conventions for New Files

- **New model** → `backend/app/models/<name>.py`, export in `models/__init__.py`
- **New router** → `backend/app/routers/<name>.py`, register in `main.py`
- **New schema** → `backend/app/schemas/<name>.py`, export in `schemas/__init__.py`
- **New React component** → `frontend/src/components/<Name>.js`
- **New React page** → `frontend/src/pages/<Name>.js`
- **Shared utilities** → `backend/app/utils/` or `frontend/src/utils/`

## Planned Additions

```
backend/app/
├── auth/                 # JWT auth logic (dependencies, token utils)
├── models/user.py        # User model with role field
├── routers/auth.py       # Login/register endpoints
└── schemas/user.py       # User schemas

frontend/src/
├── components/           # Reusable UI components
├── pages/                # Page-level components
├── context/              # React Context (auth state)
└── utils/                # API helpers, token storage
```
