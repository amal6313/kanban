# Implementation Plan: Task Management

## Overview

This plan transforms the existing unauthenticated CRUD backend and simple React frontend into a role-based, ownership-aware Kanban board. Implementation proceeds bottom-up: database models → auth layer → updated task endpoints → frontend auth and board UI. Each step builds on the previous, ending with full integration and wiring.

## Tasks

- [ ] 1. Set up User model, auth utilities, and dependencies
  - [x] 1.1 Create User model and update Task model with ownership fields
    - Create `backend/app/models/user.py` with the User model (id, username, email, hashed_password, role, is_active, created_at)
    - Update `backend/app/models/task.py` to add `owner_id` (ForeignKey to users.id, non-nullable) and `assignee_id` (ForeignKey to users.id, nullable) columns with relationships
    - Update `backend/app/models/__init__.py` to export User
    - _Requirements: 1.1, 1.4, 5.1_

  - [x] 1.2 Create auth utilities module
    - Create `backend/app/auth/__init__.py`
    - Create `backend/app/auth/utils.py` with JWT token creation/verification (python-jose) and password hashing (passlib[bcrypt])
    - Define `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` constants
    - Implement `create_access_token(data: dict)` and `verify_token(token: str)` functions
    - Implement `hash_password(password: str)` and `verify_password(plain: str, hashed: str)` functions
    - _Requirements: 1.5, 2.6, 3.5, 4.6, 5.6, 6.5_

  - [ ] 1.3 Create auth dependencies
    - Create `backend/app/auth/dependencies.py` with `get_current_user` and `require_admin` FastAPI dependencies
    - `get_current_user`: extract Bearer token via OAuth2PasswordBearer, decode JWT, lookup user in DB, raise 401 if invalid/expired
    - `require_admin`: depends on `get_current_user`, raise 403 if user.role != "admin"
    - _Requirements: 1.5, 2.6, 3.5, 4.6, 5.6, 6.5_

  - [ ] 1.4 Create User schemas and auth router
    - Create `backend/app/schemas/user.py` with `UserCreate`, `UserResponse`, `LoginRequest`, `TokenResponse` schemas
    - Create `backend/app/routers/auth.py` with `POST /api/auth/register` and `POST /api/auth/login` endpoints
    - Register auth router in `backend/app/main.py`
    - Update `backend/app/schemas/__init__.py` to export new user schemas
    - _Requirements: 1.5, 6.5_

  - [ ] 1.5 Update backend dependencies
    - Add `python-jose[cryptography]` and `passlib[bcrypt]` to `backend/requirements.txt`
    - _Requirements: 1.5_

- [ ] 2. Checkpoint - Ensure auth system builds correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 3. Update task schemas and endpoints with auth and authorization
  - [ ] 3.1 Update task Pydantic schemas
    - Update `backend/app/schemas/task.py`: revise `TaskCreate` (title with Field min/max, description with max 2000, field_validator for whitespace), `TaskUpdate` (title/description only, validators), add `TaskMoveRequest`, `TaskAssignRequest`, update `TaskResponse` to include `owner_id` and `assignee_id`
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.7, 4.1, 4.7, 5.1_

  - [ ] 3.2 Create authorization helpers and column adjacency logic
    - Create `backend/app/auth/authorization.py` with `check_task_owner_or_admin` and `check_task_owner` helpers
    - Add `COLUMN_ORDER`, `ADJACENT_MAP`, and `is_adjacent_move` function in the same file or a dedicated `backend/app/utils/columns.py`
    - _Requirements: 2.3, 3.3, 4.1, 4.2, 4.3, 5.4_

  - [ ] 3.3 Rewrite task router with auth and authorization
    - Update `backend/app/routers/tasks.py`: add `get_current_user` dependency to all endpoints
    - `POST /api/tasks`: set `owner_id` from current user, ignore client-supplied status
    - `PUT /api/tasks/{task_id}`: enforce owner-or-admin for edit (title/description only)
    - `DELETE /api/tasks/{task_id}`: enforce owner-or-admin
    - `GET /api/tasks` and `GET /api/tasks/{task_id}`: require authentication only
    - Add `PATCH /api/tasks/{task_id}/move`: enforce owner-only, validate adjacency, reject invalid/non-adjacent status
    - Add `PATCH /api/tasks/{task_id}/assign`: enforce owner-or-admin, validate assignee existence (or null to unassign)
    - Follow validation order: auth → format → existence → authorization
    - _Requirements: 1.1, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [ ] 3.4 Register updated task router in main
    - Ensure `backend/app/main.py` imports and includes both `auth` and `tasks` routers
    - _Requirements: 1.5, 6.5_

- [ ] 4. Checkpoint - Ensure backend compiles and endpoints respond
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Backend testing
  - [ ] 5.1 Set up test infrastructure
    - Create `backend/tests/conftest.py` with fixtures: in-memory SQLite engine, test session, TestClient, helper functions to create test users (admin and regular) and obtain JWT tokens
    - Add `pytest`, `httpx`, and `hypothesis` to `backend/requirements.txt` (dev dependencies)
    - _Requirements: 1.1, 1.5_

  - [ ]* 5.2 Write property test for task creation defaults (Property 1)
    - **Property 1: Task creation sets owner and defaults**
    - Create `backend/tests/properties/test_task_create.py`
    - Use Hypothesis to generate valid titles (1-255 non-whitespace-only chars) and optional descriptions
    - Verify: status == "todo", owner_id == requesting user's id, description defaults to ""
    - **Validates: Requirements 1.1, 1.4, 1.6**

  - [ ]* 5.3 Write property test for invalid title rejection (Property 2)
    - **Property 2: Invalid titles are rejected on create and update**
    - Create or extend `backend/tests/properties/test_task_create.py`
    - Use Hypothesis to generate empty, whitespace-only, and overlength (>255) titles
    - Verify: 422 response, no task created/modified
    - **Validates: Requirements 1.2, 1.3, 2.7**

  - [ ]* 5.4 Write property test for partial update (Property 3)
    - **Property 3: Partial update preserves unmodified fields**
    - Create `backend/tests/properties/test_task_update.py`
    - Use Hypothesis to generate subsets of editable fields with valid values
    - Verify: only specified fields change, other fields remain identical
    - **Validates: Requirements 2.1, 2.2, 2.5**

  - [ ]* 5.5 Write property test for non-owner/non-admin mutation rejection (Property 4)
    - **Property 4: Non-owner non-admin users cannot mutate others' tasks**
    - Create `backend/tests/properties/test_task_auth.py`
    - Verify: edit, delete, assign by non-owner non-admin returns 403, task unchanged
    - **Validates: Requirements 2.3, 3.3, 5.4**

  - [ ]* 5.6 Write property test for move adjacency (Property 5)
    - **Property 5: Move adjacency enforcement**
    - Create `backend/tests/properties/test_task_move.py`
    - Use Hypothesis to generate all combinations of current status and target status
    - Verify: adjacent moves succeed, non-adjacent moves return 400, task unchanged on rejection
    - **Validates: Requirements 4.1, 4.2, 4.5**

  - [ ]* 5.7 Write property test for move owner-only (Property 6)
    - **Property 6: Move is owner-only**
    - Extend `backend/tests/properties/test_task_move.py`
    - Verify: non-owner (including admin) move returns 403, task status unchanged
    - **Validates: Requirements 4.3**

  - [ ]* 5.8 Write property test for assignment round-trip (Property 7)
    - **Property 7: Assignment round-trip**
    - Create `backend/tests/properties/test_task_assign.py`
    - Verify: assign user → read shows assignee_id, assign null → read shows null
    - **Validates: Requirements 5.1, 5.2, 5.5**

  - [ ]* 5.9 Write property test for assignment to non-existent user (Property 8)
    - **Property 8: Assignment to non-existent user is rejected**
    - Extend `backend/tests/properties/test_task_assign.py`
    - Verify: non-existent assignee_id returns 404, task unchanged
    - **Validates: Requirements 5.3**

  - [ ]* 5.10 Write property test for unauthenticated request rejection (Property 9)
    - **Property 9: Unauthenticated requests are always rejected**
    - Create or extend `backend/tests/properties/test_task_auth.py`
    - Verify: all endpoints return 401 without valid JWT, no DB changes
    - **Validates: Requirements 1.5, 2.6, 3.5, 4.6, 5.6, 6.5**

  - [ ]* 5.11 Write property test for task listing order (Property 10)
    - **Property 10: Task listing returns all tasks ordered by creation date**
    - Create `backend/tests/properties/test_task_list.py`
    - Verify: N tasks created → N returned, ordered by created_at ascending, all fields present
    - **Validates: Requirements 6.1, 6.4**

  - [ ]* 5.12 Write unit tests for edge cases
    - Create `backend/tests/unit/test_task_crud.py` with tests for: empty payload update, delete non-existent task (404), validation order, non-positive-integer task_id (422), get single task by ID
    - _Requirements: 2.8, 3.4, 3.6, 3.7, 6.2, 6.7_

- [ ] 6. Checkpoint - Ensure all backend tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Frontend auth context and utilities
  - [ ] 7.1 Create API utility module
    - Create `frontend/src/utils/api.js` with `apiFetch` wrapper that injects JWT from localStorage, handles error responses (401 → clear token, throw ApiError with status and detail)
    - _Requirements: 1.5, 6.5, 8.8_

  - [ ] 7.2 Create AuthContext
    - Create `frontend/src/context/AuthContext.js` with React Context providing: `user` (current user object with id, username, role), `token`, `login(username, password)`, `register(username, email, password)`, `logout()`
    - Store token in localStorage, decode user info from JWT payload or fetch from a /me endpoint
    - _Requirements: 1.5, 8.5, 8.6_

  - [ ] 7.3 Create LoginPage component
    - Create `frontend/src/pages/LoginPage.js` with login and registration forms
    - On successful login/register, store token and redirect to board
    - Display inline validation errors from API responses
    - _Requirements: 1.5, 8.8_

- [ ] 8. Frontend board components
  - [ ] 8.1 Create Board page component
    - Create `frontend/src/pages/Board.js` that fetches all tasks via `apiFetch`, distributes tasks into three columns by status, shows loading indicator during fetch, shows error banner on failure while preserving previously loaded data
    - _Requirements: 6.1, 7.1, 7.3, 7.4, 7.6, 7.7_

  - [ ] 8.2 Create Column component
    - Create `frontend/src/components/Column.js` that renders column header, list of TaskCard components, and empty-state placeholder when no tasks
    - _Requirements: 7.1, 7.8_

  - [ ] 8.3 Create TaskCard component
    - Create `frontend/src/components/TaskCard.js` displaying: title, truncated description (max 100 chars + ellipsis), owner name, assignee name
    - Visually distinguish current user's tasks (border/background variation)
    - Show move controls (adjacent columns only) for owner's tasks
    - Show edit/delete/assign controls for owner; show all controls for admin; hide/disable for non-owner non-admin
    - _Requirements: 7.2, 7.3, 7.5, 8.4, 8.5, 8.6_

  - [ ] 8.4 Create TaskFormModal component
    - Create `frontend/src/components/TaskFormModal.js` for create and edit modes
    - Title field: required, max 255 chars; Description field: optional, max 2000 chars
    - Pre-populate fields in edit mode; preserve input on API error
    - On success, close modal and trigger board refresh
    - _Requirements: 8.1, 8.2, 8.3, 8.8_

  - [ ] 8.5 Create AssignModal component
    - Create `frontend/src/components/AssignModal.js` with a selectable list of active users and an option to remove assignment
    - Fetch user list from API (add GET /api/users endpoint if needed)
    - On selection, call assign endpoint and refresh board
    - _Requirements: 8.7_

  - [ ] 8.6 Create delete confirmation and wire interactions
    - Add confirmation dialog before delete actions
    - Wire all board interactions: create, edit, move, assign, delete → call corresponding API endpoints → refresh board
    - _Requirements: 8.2, 8.9, 7.4_

- [ ] 9. Wire frontend routing and App shell
  - [ ] 9.1 Update App.js with routing and auth integration
    - Replace current App.js content with routing: unauthenticated → LoginPage, authenticated → Board
    - Wrap app in AuthContext provider
    - Add error boundary around Board
    - _Requirements: 7.1, 7.6, 8.5, 8.6_

  - [ ] 9.2 Update frontend dependencies
    - Add `react-router-dom` to `frontend/package.json` for routing (if used) or implement simple conditional rendering
    - _Requirements: 7.1_

- [ ] 10. Checkpoint - Ensure frontend renders correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Frontend testing
  - [ ]* 11.1 Write property test for description truncation (Property 11)
    - **Property 11: Description truncation in UI**
    - Create `frontend/src/__tests__/properties/board.property.test.js`
    - Use fast-check to generate strings 0-5000 chars
    - Verify: ≤100 chars → unchanged, >100 chars → first 100 + "..."
    - **Validates: Requirements 7.2**

  - [ ]* 11.2 Write property test for task distribution by status (Property 12)
    - **Property 12: Task distribution by column status**
    - Extend `frontend/src/__tests__/properties/board.property.test.js`
    - Use fast-check to generate arrays of tasks with random statuses
    - Verify: each task placed in exactly one correct column, none omitted, none duplicated
    - **Validates: Requirements 7.3**

  - [ ]* 11.3 Write property test for move controls visibility (Property 13)
    - **Property 13: Move controls show only adjacent columns**
    - Extend `frontend/src/__tests__/properties/board.property.test.js`
    - Verify: todo → only "In Progress", done → only "In Progress", in_progress → both "To Do" and "Done"
    - **Validates: Requirements 8.4**

  - [ ]* 11.4 Write unit tests for frontend components
    - Create `frontend/src/__tests__/Board.test.js`, `TaskCard.test.js`, `TaskFormModal.test.js`
    - Test: three columns in correct order, loading indicator, empty-state placeholders, form pre-population, role-based control visibility, error state with preserved data, delete confirmation prompt
    - Add `@testing-library/react`, `@testing-library/jest-dom`, and `fast-check` to package.json devDependencies
    - _Requirements: 7.1, 7.5, 7.7, 7.8, 8.1, 8.3, 8.5, 8.6, 8.9_

- [ ] 12. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Backend uses in-memory SQLite for test speed; integration tests use PostgreSQL via docker-compose
- Frontend property tests target pure logic functions extracted from components

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.5"] },
    { "id": 1, "tasks": ["1.3", "1.4"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["3.3", "3.4"] },
    { "id": 4, "tasks": ["5.1", "7.1"] },
    { "id": 5, "tasks": ["5.2", "5.3", "5.4", "5.5", "5.6", "5.7", "5.8", "5.9", "5.10", "5.11", "5.12", "7.2"] },
    { "id": 6, "tasks": ["7.3", "8.1"] },
    { "id": 7, "tasks": ["8.2", "8.3", "8.4", "8.5"] },
    { "id": 8, "tasks": ["8.6", "9.1", "9.2"] },
    { "id": 9, "tasks": ["11.1", "11.2", "11.3", "11.4"] }
  ]
}
```
