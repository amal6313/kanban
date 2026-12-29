# Design Document: Task Management

## Overview

This design covers the full task management feature for MiniKanban, transforming the existing unauthenticated CRUD backend and simple React frontend into a role-based, ownership-aware Kanban board. The system enforces that only task owners can move tasks (admins have no special move privileges), supports adjacent-column-only transitions, and provides assignment capabilities.

The implementation builds incrementally on the existing FastAPI + SQLAlchemy backend and React frontend, adding:
- A User model and JWT authentication layer
- Ownership and role-based authorization on all task endpoints
- A dedicated move endpoint enforcing adjacency rules
- An assignment endpoint with user existence validation
- A redesigned React frontend with auth context, role-aware UI, and proper form handling

## Architecture

```mermaid
graph TB
    subgraph Frontend["Frontend (React 18)"]
        AuthCtx[Auth Context]
        Board[Board Page]
        TaskForm[Task Form Modal]
        AssignForm[Assign Modal]
    end

    subgraph Backend["Backend (FastAPI)"]
        AuthRouter["/api/auth"]
        TaskRouter["/api/tasks"]
        AuthDep[get_current_user]
        RoleDep[require_admin]
        DB[(PostgreSQL 16)]
    end

    Board --> |"GET /api/tasks"| TaskRouter
    TaskForm --> |"POST/PUT /api/tasks"| TaskRouter
    Board --> |"PATCH /api/tasks/:id/move"| TaskRouter
    AssignForm --> |"PATCH /api/tasks/:id/assign"| TaskRouter
    AuthCtx --> |"POST /api/auth/login"| AuthRouter
    TaskRouter --> AuthDep
    AuthDep --> DB
    TaskRouter --> DB
```

### Request Flow

```mermaid
sequenceDiagram
    participant UI as Board UI
    participant API as FastAPI
    participant Auth as Auth Dependency
    participant DB as PostgreSQL

    UI->>API: Request (Bearer JWT)
    API->>Auth: Validate token
    Auth->>DB: Lookup user
    Auth-->>API: Current user (id, role)
    API->>API: Validate request body
    API->>DB: Check resource existence
    API->>API: Check authorization (ownership/role)
    API->>DB: Execute operation
    API-->>UI: Response (200/201/204)
```

### Validation Order

All mutating endpoints enforce this validation sequence (returning the first failure):
1. **Authentication** — Is the JWT valid? → 401 if not
2. **Format validation** — Is the request body/params well-formed? → 422 if not
3. **Existence** — Does the referenced resource exist? → 404 if not
4. **Authorization** — Does the user have permission? → 403 if not

## Components and Interfaces

### Backend Components

#### 1. Auth Module (`backend/app/auth/`)

| File | Responsibility |
|------|---------------|
| `dependencies.py` | `get_current_user` and `require_admin` FastAPI dependencies |
| `utils.py` | JWT creation/verification, password hashing |

```python
# dependencies.py
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Decode JWT, lookup user, raise 401 if invalid/expired."""
    ...

async def require_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """Raise 403 if current_user.role != 'admin'."""
    ...
```

#### 2. User Model (`backend/app/models/user.py`)

```python
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="user")  # "admin" | "user"
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

#### 3. Task Router Endpoints (`backend/app/routers/tasks.py`)

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/tasks` | GET | List all tasks | Authenticated |
| `/api/tasks` | POST | Create task | Authenticated |
| `/api/tasks/{task_id}` | GET | Get single task | Authenticated |
| `/api/tasks/{task_id}` | PUT | Edit task (title/description) | Owner or Admin |
| `/api/tasks/{task_id}` | DELETE | Delete task | Owner or Admin |
| `/api/tasks/{task_id}/move` | PATCH | Move task to adjacent column | Owner ONLY |
| `/api/tasks/{task_id}/assign` | PATCH | Assign/unassign user | Owner or Admin |

#### 4. Auth Router Endpoints (`backend/app/routers/auth.py`)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | Authenticate, return JWT |

### Frontend Components

| Component | Location | Responsibility |
|-----------|----------|---------------|
| `AuthContext` | `src/context/AuthContext.js` | JWT storage, login/logout, current user state |
| `Board` | `src/pages/Board.js` | Fetches tasks, distributes to columns |
| `Column` | `src/components/Column.js` | Renders column header, task cards, empty state |
| `TaskCard` | `src/components/TaskCard.js` | Displays task info, action buttons based on ownership/role |
| `TaskFormModal` | `src/components/TaskFormModal.js` | Create/edit form with validation |
| `AssignModal` | `src/components/AssignModal.js` | User selection for assignment |
| `LoginPage` | `src/pages/LoginPage.js` | Login/register forms |
| `api` | `src/utils/api.js` | Centralized fetch wrapper with JWT header injection |

### Frontend API Utility

```javascript
// src/utils/api.js
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("access_token");
  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.detail || "Request failed");
  }
  if (res.status === 204) return null;
  return res.json();
}
```

## Data Models

### Database Schema

```mermaid
erDiagram
    users {
        int id PK
        varchar(100) username UK
        varchar(255) email UK
        varchar(255) hashed_password
        varchar(20) role
        boolean is_active
        timestamp created_at
    }

    tasks {
        int id PK
        varchar(255) title
        text description
        varchar(50) status
        int owner_id FK
        int assignee_id FK "nullable"
        timestamp created_at
        timestamp updated_at
    }

    users ||--o{ tasks : "owns"
    users ||--o{ tasks : "assigned to"
```

### Updated Task Model

```python
class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(50), default="todo")
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    assignee_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())

    owner: Mapped["User"] = relationship("User", foreign_keys=[owner_id])
    assignee: Mapped[Optional["User"]] = relationship("User", foreign_keys=[assignee_id])
```

### Pydantic Schemas

```python
# Task Schemas
class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = Field(default="", max_length=2000)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Title must not be blank or whitespace-only")
        return v.strip()

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("Title must not be blank or whitespace-only")
        return v.strip() if v is not None else v

class TaskMoveRequest(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def valid_status(cls, v: str) -> str:
        if v not in ("todo", "in_progress", "done"):
            raise ValueError("Status must be one of: todo, in_progress, done")
        return v

class TaskAssignRequest(BaseModel):
    assignee_id: Optional[int] = None

class TaskResponse(BaseModel):
    id: int
    title: str
    description: str
    status: str
    owner_id: int
    assignee_id: Optional[int]
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
```

### Column Adjacency Logic

```python
COLUMN_ORDER = ["todo", "in_progress", "done"]

ADJACENT_MAP: dict[str, set[str]] = {
    "todo": {"in_progress"},
    "in_progress": {"todo", "done"},
    "done": {"in_progress"},
}

def is_adjacent_move(current: str, target: str) -> bool:
    """Return True if target is adjacent to current in the workflow."""
    return target in ADJACENT_MAP.get(current, set())
```

### Authorization Helper

```python
def check_task_owner_or_admin(task: Task, user: User) -> None:
    """Raise 403 if user is neither the task owner nor an admin."""
    if user.role != "admin" and task.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

def check_task_owner(task: Task, user: User) -> None:
    """Raise 403 if user is not the task owner. Admins have NO special privilege."""
    if task.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Only the task owner can perform this action")
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Task creation sets owner and defaults

*For any* authenticated user and any valid title (1-255 non-whitespace-only characters) and any optional description (0-2000 characters), creating a task SHALL produce a task with `status == "todo"`, `owner_id == requesting_user.id`, and `description == ""` when description is omitted, regardless of any client-supplied status value.

**Validates: Requirements 1.1, 1.4, 1.6**

### Property 2: Invalid titles are rejected on create and update

*For any* string that is empty, consists entirely of whitespace characters, or exceeds 255 characters, both task creation and task update operations SHALL reject the request with a 422 error and the database SHALL remain unchanged (no new task created, no existing task modified).

**Validates: Requirements 1.2, 1.3, 2.7**

### Property 3: Partial update preserves unmodified fields

*For any* existing task and any valid update payload containing a non-empty subset of editable fields (title, description), the update operation SHALL modify only the specified fields and leave all other fields (id, status, owner_id, assignee_id, created_at) unchanged.

**Validates: Requirements 2.1, 2.2, 2.5**

### Property 4: Non-owner non-admin users cannot mutate others' tasks

*For any* task and any authenticated user who is neither the task's owner nor an admin, edit, delete, and assign operations SHALL return 403 and the task SHALL remain unchanged in the database.

**Validates: Requirements 2.3, 3.3, 5.4**

### Property 5: Move adjacency enforcement

*For any* task in column C and any target column T, the move operation SHALL succeed if and only if T is adjacent to C in the sequence [todo, in_progress, done]. Non-adjacent moves (including moves to the same column) SHALL be rejected with 400, and the task status SHALL remain at C. Adjacency is bidirectional (forward and backward moves are both permitted).

**Validates: Requirements 4.1, 4.2, 4.5**

### Property 6: Move is owner-only

*For any* task and any authenticated user (including users with admin role) who is not the task owner, the move operation SHALL return 403 and the task status SHALL remain unchanged.

**Validates: Requirements 4.3**

### Property 7: Assignment round-trip

*For any* task owned by user U and any existing active user A, assigning A then reading the task SHALL return `assignee_id == A.id`. Subsequently assigning `null` then reading the task SHALL return `assignee_id == null`. The operation SHALL succeed for both owners and admins.

**Validates: Requirements 5.1, 5.2, 5.5**

### Property 8: Assignment to non-existent user is rejected

*For any* assignee_id value that does not correspond to an existing user in the database, the assignment operation SHALL return 404 and the task's assignee_id SHALL remain at its previous value (unchanged).

**Validates: Requirements 5.3**

### Property 9: Unauthenticated requests are always rejected

*For any* task endpoint (create, list, get, update, delete, move, assign) and any request body content, a request without a valid JWT token SHALL return 401 without performing any database modifications.

**Validates: Requirements 1.5, 2.6, 3.5, 4.6, 5.6, 6.5**

### Property 10: Task listing returns all tasks ordered by creation date

*For any* set of N tasks in the database (created by various users), the list endpoint called by any authenticated user SHALL return exactly N tasks ordered by `created_at` ascending, and each task object SHALL include all required fields (id, title, description, status, owner_id, assignee_id, created_at, updated_at).

**Validates: Requirements 6.1, 6.4**

### Property 11: Description truncation in UI

*For any* task description string, the Board UI card SHALL display: the full description if its length is 100 characters or fewer, or exactly the first 100 characters followed by an ellipsis ("...") if its length exceeds 100 characters.

**Validates: Requirements 7.2**

### Property 12: Task distribution by column status

*For any* set of tasks returned by the API, the Board UI SHALL place each task into the column matching its `status` field ("todo" → "To Do", "in_progress" → "In Progress", "done" → "Done"), with no task appearing in more than one column and no task omitted.

**Validates: Requirements 7.3**

### Property 13: Move controls show only adjacent columns

*For any* task card displayed on the board where the current user is the task owner, the move controls SHALL offer exactly the adjacent column(s) as targets: tasks in "To Do" offer only "In Progress", tasks in "Done" offer only "In Progress", and tasks in "In Progress" offer both "To Do" and "Done".

**Validates: Requirements 8.4**

## Error Handling

### Backend Error Strategy

| Error Type | HTTP Status | Response Format |
|-----------|-------------|-----------------|
| Missing/invalid JWT | 401 | `{"detail": "Not authenticated"}` |
| Insufficient permissions | 403 | `{"detail": "Insufficient permissions"}` |
| Resource not found | 404 | `{"detail": "Task not found"}` or `{"detail": "User not found"}` |
| Validation failure | 422 | `{"detail": [{"loc": [...], "msg": "...", "type": "..."}]}` |
| Invalid move | 400 | `{"detail": "Only adjacent column moves are permitted"}` |
| Invalid status value | 400 | `{"detail": "Invalid status value. Must be one of: todo, in_progress, done"}` |

### Frontend Error Strategy

- **Network errors**: Display a toast/banner with "Could not connect to server. Please try again."
- **401 responses**: Clear stored token, redirect to login page.
- **403 responses**: Display "You don't have permission to perform this action."
- **404 responses**: Display "Task not found" and refresh the board.
- **422 responses**: Display field-level validation messages inline in the form.
- **Form preservation**: On any error, keep user input in the form (do not clear fields).

### Error Boundaries

The React app wraps the Board component in an error boundary that:
- Catches unhandled render errors
- Displays a fallback UI with a "Reload" button
- Logs the error for debugging

## Testing Strategy

### Property-Based Testing

**Library**: [Hypothesis](https://hypothesis.readthedocs.io/) for Python (backend), [fast-check](https://github.com/dubzzz/fast-check) for JavaScript (frontend)

Property-based tests validate the correctness properties defined above. Each property test runs a minimum of 100 iterations with generated inputs. Each test MUST include a comment tag referencing the design property.

**Backend property tests** (Properties 1-10):
```python
# tests/properties/test_task_properties.py
from hypothesis import given, settings
from hypothesis import strategies as st

@settings(max_examples=100)
@given(title=st.text(min_size=1, max_size=255).filter(lambda s: s.strip()))
def test_task_creation_sets_defaults(title):
    """Feature: task-management, Property 1: Task creation sets owner and defaults"""
    ...

@settings(max_examples=100)
@given(title=st.one_of(
    st.text(min_size=0, max_size=50).filter(lambda s: not s.strip()),  # whitespace-only
    st.text(min_size=256, max_size=500),  # overlength
))
def test_invalid_titles_rejected(title):
    """Feature: task-management, Property 2: Invalid titles are rejected on create and update"""
    ...
```

**Frontend property tests** (Properties 11-13):
```javascript
// src/__tests__/properties/board.property.test.js
import fc from "fast-check";

test("Feature: task-management, Property 11: Description truncation in UI", () => {
  fc.assert(
    fc.property(fc.string({ minLength: 0, maxLength: 5000 }), (desc) => {
      const result = truncateDescription(desc);
      if (desc.length <= 100) return result === desc;
      return result === desc.slice(0, 100) + "...";
    }),
    { numRuns: 100 }
  );
});
```

**Property test targets**:
- Properties 1-10: Backend business logic (creation defaults, validation, authorization, adjacency, assignment)
- Properties 11-13: Frontend pure logic (description truncation, task distribution, move control visibility)
- Use in-memory SQLite for backend property tests for speed
- Use fast-check for frontend pure function tests

### Unit Testing

**Library**: pytest + httpx (FastAPI TestClient) for backend; React Testing Library + Jest for frontend

Unit tests cover specific examples and edge cases not captured by properties:
- Empty payload update returns task unchanged without modifying updated_at (Req 2.8)
- Delete of non-existent task returns 404 (Req 3.4)
- Validation order is correct: authentication → format → existence → authorization (Req 3.6)
- Task ID format validation: non-positive-integer IDs return 422 (Req 3.7, 6.7)
- Get single task by ID returns full representation (Req 6.2)
- Board renders three columns in correct order (Req 7.1)
- Board shows loading indicator during fetch (Req 7.7)
- Board shows empty-state placeholder for columns with zero tasks (Req 7.8)
- Error state preserves previously loaded data (Req 7.6)
- Create form appears on button click with correct field constraints (Req 8.1)
- Edit form pre-populates with current values (Req 8.3)
- Delete prompts for confirmation (Req 8.9)
- Form input preserved on API error (Req 8.8)

### Integration Testing

**Library**: pytest with Docker-based PostgreSQL (via docker-compose)

Integration tests verify end-to-end flows:
- Full task lifecycle: create → edit → move → assign → delete
- JWT authentication flow: register → login → use token → token expiry
- Concurrent operations don't corrupt data
- Database constraint enforcement (FK violations on owner_id, assignee_id)
- Validation order across multiple failing conditions simultaneously

### Frontend Testing

**Library**: React Testing Library + Jest + fast-check

- Component rendering with different auth states (logged out, user role, admin role)
- Form validation behavior (character limits, required fields, inline errors)
- Role-based UI control visibility (8.5, 8.6)
- API error handling and form state preservation
- Column rendering and task distribution
- Owner visual distinction (7.5)

### Test Organization

```
backend/
├── tests/
│   ├── conftest.py              # Fixtures (test DB, test client, auth helpers)
│   ├── properties/              # Property-based tests (Properties 1-10)
│   │   ├── test_task_create.py
│   │   ├── test_task_update.py
│   │   ├── test_task_move.py
│   │   ├── test_task_assign.py
│   │   └── test_task_auth.py
│   ├── unit/                    # Unit tests (examples and edge cases)
│   │   ├── test_task_crud.py
│   │   ├── test_task_move.py
│   │   ├── test_task_assign.py
│   │   ├── test_validation_order.py
│   │   └── test_auth.py
│   └── integration/             # Integration tests
│       └── test_task_lifecycle.py
frontend/
├── src/
│   ├── __tests__/               # React component tests
│   │   ├── Board.test.js
│   │   ├── TaskCard.test.js
│   │   └── TaskFormModal.test.js
│   └── __tests__/properties/    # Frontend property tests (Properties 11-13)
│       └── board.property.test.js
```
