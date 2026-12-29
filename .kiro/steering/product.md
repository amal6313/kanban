# MiniKanban - Product Overview

## Purpose

MiniKanban is a lightweight Kanban board application for managing tasks through visual workflow columns. It supports team collaboration with role-based access control.

## Roles

### Admin
- Full CRUD on all tasks (any user's tasks)
- Manage users (create, deactivate, assign roles)
- Configure board settings (columns, WIP limits)
- View activity logs

### User
- Create, edit, and delete their own tasks
- Move tasks between columns (To Do, In Progress, Done)
- View all tasks on the board (read-only for others' tasks)

## Core Features

1. **Board View** - Three-column Kanban board (To Do, In Progress, Done)
2. **Task Management** - Create tasks with title and description, move between columns
3. **Authentication** - JWT-based login/registration
4. **Role-Based Access** - Admin and User permissions enforced on both frontend and backend
5. **Real-time Updates** - Board reflects current state on each interaction

## Task Lifecycle

```
[To Do] → [In Progress] → [Done]
```

Tasks can move forward or backward between adjacent columns.

## Non-Goals

- No real-time WebSocket sync (polling or refresh-based)
- No file attachments
- No multi-board support (single board per deployment)
- No notification system
