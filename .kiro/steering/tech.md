# MiniKanban - Tech Stack

## Backend

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | FastAPI | 0.115.x |
| Server | Uvicorn | 0.34.x |
| ORM | SQLAlchemy | 2.0.x |
| Validation | Pydantic | 2.10.x |
| DB Driver | psycopg2-binary | 2.9.x |
| Auth | python-jose (JWT) | planned |
| Password Hashing | passlib[bcrypt] | planned |

## Frontend

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | React | 18.x |
| Tooling | Create React App | 5.x |
| HTTP | Fetch API (native) | - |

## Database

- **PostgreSQL 16** (Alpine image)
- Single database: `kanban`
- Connection via SQLAlchemy with sync driver

## Infrastructure

- **Docker Compose** for local development and deployment
- Three services: `db`, `backend`, `frontend`
- Backend hot-reloads via volume mount in dev
- PostgreSQL data persisted in named volume `pgdata`

## Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `POSTGRES_USER` | DB username | kanban |
| `POSTGRES_PASSWORD` | DB password | kanban |
| `POSTGRES_DB` | DB name | kanban |
| `DATABASE_URL` | Full connection string (backend) | built from above |
| `REACT_APP_API_URL` | Backend URL (frontend) | http://localhost:8000 |

## Ports

| Service | Port |
|---------|------|
| Frontend | 3000 |
| Backend | 8000 |
| PostgreSQL | 5432 |
