# Requirements Document

## Introduction

This document defines the requirements for the Task Management feature of MiniKanban. Task Management is the core functionality of the Kanban board, enabling authenticated users to create, edit, delete, move, and assign tasks across three workflow columns (To Do, In Progress, Done). The feature enforces role-based access control where Admins have full CRUD on all tasks and Users have CRUD on their own tasks with read-only access to others' tasks.

## Glossary

- **Task_Service**: The backend FastAPI application responsible for task CRUD operations, column transitions, and assignment logic, exposed under the `/api/tasks` prefix.
- **Board_UI**: The frontend React application that renders the Kanban board and task interactions.
- **Task**: A work item with a title, description, status (column), owner, and optional assignee.
- **Column**: One of three workflow stages: "To Do", "In Progress", or "Done", represented by the status field values `todo`, `in_progress`, and `done`.
- **Admin**: A user with the `admin` role who has full CRUD access to all tasks.
- **User**: A user with the `user` role who can manage their own tasks and view others' tasks as read-only.
- **Owner**: The user who created a task. Ownership is assigned at creation and does not change.
- **Assignee**: The user to whom a task is assigned. A task may have zero or one assignee.
- **Adjacent_Column**: A column that is directly next to the current column in the workflow sequence (To Do ↔ In Progress ↔ Done).

## Requirements

### Requirement 1: Create Task

**User Story:** As a user, I want to create a new task on the board, so that I can track work items in my workflow.

#### Acceptance Criteria

1. WHEN an authenticated user submits a task creation request with a title of 1 to 255 characters (not blank or whitespace-only) and an optional description of up to 2000 characters, THE Task_Service SHALL create the task with status `todo`, description defaulting to empty string if omitted, and the requesting user as the Owner.
2. IF a task creation request is submitted with a title exceeding 255 characters, THEN THE Task_Service SHALL reject the request with a 422 validation error indicating the title length constraint.
3. IF a task creation request is submitted with a missing, empty, or whitespace-only title, THEN THE Task_Service SHALL reject the request with a 422 validation error indicating the title is required.
4. WHEN a task is successfully created, THE Task_Service SHALL return the task representation including id, title, description, status, owner_id, assignee_id, created_at, and updated_at fields with HTTP status 201.
5. IF an unauthenticated request attempts to create a task, THEN THE Task_Service SHALL return a 401 error.
6. IF a task creation request includes a status value, THEN THE Task_Service SHALL ignore the client-supplied status and set the task status to `todo`.

### Requirement 2: Edit Task

**User Story:** As a user, I want to edit my tasks, so that I can update the title and description as requirements change.

#### Acceptance Criteria

1. WHEN the Owner submits an update request containing a title between 1 and 255 characters (trimmed) and/or a description of at most 2000 characters, THE Task_Service SHALL update only the provided fields, set the updated_at timestamp to the current time, and return the full updated task with HTTP status 200.
2. WHEN an Admin submits a valid update request for any task, THE Task_Service SHALL update only the provided fields, set the updated_at timestamp to the current time, and return the full updated task with HTTP status 200.
3. IF a User submits an update request for a task they do not own, THEN THE Task_Service SHALL reject the request with a 403 error and leave the task unchanged.
4. IF an update request is submitted for a non-existent task, THEN THE Task_Service SHALL return a 404 error.
5. WHEN an update request includes only a subset of editable fields, THE Task_Service SHALL update only the provided fields and leave other fields unchanged.
6. IF an unauthenticated request attempts to update a task, THEN THE Task_Service SHALL return a 401 error.
7. IF an update request provides a title that is empty, whitespace-only, or exceeds 255 characters, THEN THE Task_Service SHALL reject the request with a 422 error indicating the validation failure and leave the task unchanged.
8. IF an update request provides no editable fields (empty payload), THEN THE Task_Service SHALL return the task unchanged with HTTP status 200 without modifying the updated_at timestamp.

### Requirement 3: Delete Task

**User Story:** As a user, I want to delete my tasks, so that I can remove work items that are no longer relevant.

#### Acceptance Criteria

1. WHEN the Owner submits a delete request for a task, THE Task_Service SHALL permanently remove the task from the database and return HTTP status 204 with no response body.
2. WHEN an Admin submits a delete request for any task regardless of ownership, THE Task_Service SHALL permanently remove the task from the database and return HTTP status 204 with no response body.
3. IF a User submits a delete request for a task they do not own, THEN THE Task_Service SHALL reject the request with HTTP status 403 and a response body containing a detail message indicating insufficient permissions.
4. IF a delete request references a task_id that does not exist in the database, THEN THE Task_Service SHALL return HTTP status 404 with a response body containing a detail message indicating the task was not found.
5. IF an unauthenticated request attempts to delete a task, THEN THE Task_Service SHALL return HTTP status 401 with a response body containing a detail message indicating authentication is required.
6. THE Task_Service SHALL validate delete requests in the following order: authentication, then task_id format validation, then task existence, then ownership authorization, returning the error response for the first check that fails.
7. IF a delete request provides a task_id that is not a positive integer, THEN THE Task_Service SHALL return HTTP status 422 with a response body containing a detail message indicating the task_id format is invalid, regardless of whether a task with that identifier exists.

### Requirement 4: Move Task Between Columns

**User Story:** As a user, I want to move tasks between adjacent columns, so that I can reflect the progress of work items through the workflow.

#### Acceptance Criteria

1. WHEN the Owner submits a move request to an Adjacent_Column, THE Task_Service SHALL update the task status to the target column value and return the updated task with HTTP 200.
2. IF a move request specifies a non-adjacent column, THEN THE Task_Service SHALL reject the request with a 400 error and a message indicating only adjacent column moves are permitted, leaving the task status unchanged.
3. IF a User or Admin submits a move request for a task they do not own, THEN THE Task_Service SHALL reject the request with a 403 error, leaving the task status unchanged.
4. IF a move request is submitted for a non-existent task, THEN THE Task_Service SHALL return a 404 error.
5. THE Task_Service SHALL accept moves in both directions: forward (todo → in_progress → done) and backward (done → in_progress → todo).
6. IF an unauthenticated request attempts to move a task, THEN THE Task_Service SHALL return a 401 error.
7. IF the move request body contains a status value that is not one of the recognized column values (todo, in_progress, done), THEN THE Task_Service SHALL reject the request with a 400 error and a message indicating the provided status is invalid.
8. WHEN a task is successfully moved, THE Task_Service SHALL update the task's updated_at timestamp to reflect the time of the move.


### Requirement 5: Assign Task

**User Story:** As a user, I want to assign tasks to team members, so that responsibility for work items is clear.

#### Acceptance Criteria

1. WHEN the Owner submits an assignment request with a non-null assignee_id that corresponds to an existing active user, THE Task_Service SHALL set the Assignee of the task to the specified user and return the updated task representation with a 200 status.
2. WHEN an Admin submits an assignment request for any task with a non-null assignee_id that corresponds to an existing active user, THE Task_Service SHALL set the Assignee of the task to the specified user and return the updated task representation with a 200 status.
3. IF an assignment request specifies a non-null assignee_id that does not correspond to any existing user, THEN THE Task_Service SHALL return a 404 error indicating the target user was not found, without modifying the task.
4. IF a User with role "user" submits an assignment request for a task they do not own, THEN THE Task_Service SHALL reject the request with a 403 error, without modifying the task.
5. WHEN the Owner or an Admin submits an assignment request with a null assignee_id value, THE Task_Service SHALL remove the current Assignee from the task without performing user existence checks and return the updated task representation with a 200 status.
6. IF an unauthenticated request attempts to assign a task, THEN THE Task_Service SHALL return a 401 error.
7. IF an assignment request specifies a task_id that does not correspond to any existing task, THEN THE Task_Service SHALL return a 404 error indicating the task was not found.

### Requirement 6: List and View Tasks

**User Story:** As a user, I want to view all tasks on the board, so that I can see the full picture of work in progress.

#### Acceptance Criteria

1. WHEN an authenticated user requests the task list, THE Task_Service SHALL return all tasks regardless of ownership, including for each task: id, title, description, status, owner_id, assignee_id, created_at, and updated_at fields.
2. WHEN an authenticated user requests a specific task by ID, THE Task_Service SHALL return the task representation containing: id, title, description, status, owner_id, assignee_id, created_at, and updated_at fields.
3. IF a request is made for a task ID that does not exist in the system, THEN THE Task_Service SHALL return a 404 error with a response body containing a detail message indicating the task was not found.
4. THE Task_Service SHALL return tasks ordered by creation date in ascending order.
5. IF an unauthenticated request attempts to list or view tasks, THEN THE Task_Service SHALL return a 401 error with a response body containing a detail message indicating authentication is required.
6. THE Task_Service SHALL validate view-task requests in the following order: authentication first, then task existence, returning the error response for the first check that fails.
7. IF a request is made with a task_id that is not a valid positive integer, THEN THE Task_Service SHALL return a 422 error with a response body indicating the validation failure.

### Requirement 7: Board UI Display

**User Story:** As a user, I want to see tasks organized in columns on the board, so that I can visually track workflow progress.

#### Acceptance Criteria

1. THE Board_UI SHALL display three columns labeled "To Do", "In Progress", and "Done", rendered in that left-to-right order.
2. THE Board_UI SHALL render each task as a card showing the task title, a description preview truncated to a maximum of 100 characters with a trailing ellipsis when the full description exceeds 101 characters, the owner name, and the assignee name when present.
3. WHEN the board loads, THE Board_UI SHALL fetch all tasks from the Task_Service and distribute them into the correct columns based on each task's status value ("todo" → "To Do", "in_progress" → "In Progress", "done" → "Done").
4. WHEN a task is created, edited, deleted, moved, or assigned, THE Board_UI SHALL re-fetch all tasks from the Task_Service and re-render the board within 2 seconds of the triggering action completing.
5. WHILE a user is viewing the board, THE Board_UI SHALL visually distinguish tasks owned by the current user from tasks owned by other users by applying a distinct visual style (border or background variation) to the current user's task cards.
6. IF the Task_Service fetch fails, THEN THE Board_UI SHALL display an error message indicating that tasks could not be loaded and SHALL preserve any previously loaded task data on screen.
7. WHILE the Board_UI is fetching tasks from the Task_Service, THE Board_UI SHALL display a loading indicator visible to the user.
8. IF a column contains zero tasks, THEN THE Board_UI SHALL display an empty-state placeholder message within that column indicating no tasks are present.

### Requirement 8: Board UI Task Interactions

**User Story:** As a user, I want to interact with tasks directly from the board, so that I can manage my workflow efficiently.

#### Acceptance Criteria

1. WHEN a user clicks a "Create Task" control, THE Board_UI SHALL display a form requesting a title (required, maximum 255 characters) and an optional description (maximum 2000 characters).
2. WHEN a user submits the create or edit form with valid data, THE Board_UI SHALL send the request to the Task_Service and, upon success, close the form and refresh the board to reflect the change.
3. WHEN a user clicks on a task card they own, THE Board_UI SHALL display an editable form pre-populated with the task's current title and description.
4. WHEN a user initiates a move action on a task they own, THE Board_UI SHALL present controls offering only the valid adjacent column(s) as move targets.
5. WHEN a user views a task they do not own, THE Board_UI SHALL disable or hide edit, move, delete, and assign controls on that task card and display a visual indicator that the task is read-only.
6. WHILE the user has the Admin role, THE Board_UI SHALL display edit, move, delete, and assign controls on all task cards regardless of ownership.
7. WHEN a user initiates an assign action on a task they own or have Admin role, THE Board_UI SHALL display a selectable list of active users to choose as the Assignee, including an option to remove the current assignment.
8. IF a task interaction request to the Task_Service fails, THEN THE Board_UI SHALL display an error message indicating the failure reason and preserve any unsaved user input in the form.
9. WHEN a task Owner or Admin clicks a delete control on a task card, THE Board_UI SHALL prompt for confirmation before sending the delete request to the Task_Service.
