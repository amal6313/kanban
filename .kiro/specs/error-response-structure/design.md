# Design Document: Standardized Error Response Structure

## Overview

This design introduces a unified error response envelope for the MiniKanban backend. Every error — whether raised intentionally by application code, triggered by Pydantic validation, or caused by an unhandled exception — will produce a JSON response with the same three-key structure: `message`, `status`, and `data`.

The implementation consists of four components:
1. A Pydantic response schema defining the error envelope
2. A custom exception class for application-level errors
3. Global exception handlers registered on the FastAPI app
4. Migration of existing `HTTPException` raises to the custom exception

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    FastAPI Application                     │
├──────────────────────────────────────────────────────────┤
│  Global Exception Handlers (registered in main.py)        │
│  ┌────────────────┐ ┌────────────────┐ ┌──────────────┐ │
│  │ AppException   │ │ HTTPException  │ │ Validation   │ │
│  │ Handler        │ │ Handler        │ │ Error Handler│ │
│  └───────┬────────┘ └───────┬────────┘ └──────┬───────┘ │
│          │                   │                  │         │
│          └───────────┬───────┴──────────┬───────┘         │
│                      ▼                  ▼                  │
│              ┌──────────────────────────────┐             │
│              │  Generic Exception Handler   │             │
│              │  (catch-all fallback)        │             │
│              └──────────────┬───────────────┘             │
│                             ▼                             │
│              ┌──────────────────────────────┐             │
│              │  ErrorResponse schema        │             │
│              │  {message, status, data}     │             │
│              └──────────────────────────────┘             │
└──────────────────────────────────────────────────────────┘
```

## Components

### 1. Error Response Schema (`backend/app/schemas/error.py`)

A Pydantic model defining the standard error envelope. This schema serves as documentation and can be referenced in OpenAPI specs.

```python
from __future__ import annotations

from pydantic import BaseModel, Field


class FieldError(BaseModel):
    """Individual field-level validation error."""

    location: str = Field(..., description="Dot-separated field path (e.g., 'body.email')")
    message: str = Field(..., description="Human-readable error description")


class ErrorResponse(BaseModel):
    """Standardized error response envelope."""

    message: str = Field(..., description="Human-readable summary of the error")
    status: int = Field(..., description="HTTP status code")
    data: list[FieldError] = Field(
        default_factory=list,
        description="Field-level errors (populated for validation failures)",
    )
```

### 2. Custom Exception Class (`backend/app/exceptions.py`)

A single exception class that replaces all direct `HTTPException` usage in application code.

```python
from __future__ import annotations

from typing import Any


class AppException(Exception):
    """Application-level exception with structured error data.

    Parameters
    ----------
    message : str
        Human-readable error description.
    status_code : int
        HTTP status code to return.
    data : list[dict[str, Any]] | None
        Optional list of field-level error details.
    """

    def __init__(
        self,
        message: str,
        status_code: int,
        data: list[dict[str, Any]] | None = None,
    ) -> None:
        self.message = message
        self.status_code = status_code
        self.data: list[dict[str, Any]] = data if data is not None else []
        super().__init__(message)
```

### 3. Global Exception Handlers (`backend/app/main.py`)

Four handlers registered on the FastAPI application instance via `@app.exception_handler`:

| Handler | Catches | Response |
|---------|---------|----------|
| `app_exception_handler` | `AppException` | Uses exception's message, status_code, and data directly |
| `http_exception_handler` | `HTTPException` | Maps `detail` → message, `status_code` → status, data = [] |
| `validation_exception_handler` | `RequestValidationError` | status = 422, message = summary, data = field errors |
| `generic_exception_handler` | `Exception` | status = 500, message = "Internal server error", data = [] |

Each handler returns a `JSONResponse` with the appropriate status code and body matching the `ErrorResponse` schema.

```python
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .exceptions import AppException


async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "message": exc.message,
            "status": exc.status_code,
            "data": exc.data,
        },
    )


async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "message": exc.detail,
            "status": exc.status_code,
            "data": [],
        },
    )


async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    field_errors = []
    for error in exc.errors():
        location = ".".join(str(loc) for loc in error["loc"])
        field_errors.append({
            "location": location,
            "message": error["msg"],
        })
    return JSONResponse(
        status_code=422,
        content={
            "message": "Validation failed",
            "status": 422,
            "data": field_errors,
        },
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "message": "Internal server error",
            "status": 500,
            "data": [],
        },
    )
```

Handler registration in `main.py`:

```python
app.add_exception_handler(AppException, app_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, generic_exception_handler)
```

### 4. Migration of Existing Error Raises

All `HTTPException` raises in application code are replaced with `AppException`:

**`backend/app/auth/utils.py`** — 3 raises:
```python
# Before
raise HTTPException(status_code=401, detail="Invalid credentials")

# After
from ..exceptions import AppException
raise AppException(message="Invalid credentials", status_code=401)
```

**`backend/app/routers/tasks.py`** — 3 raises (get, update, delete):
```python
# Before
raise HTTPException(status_code=404, detail="Task not found")

# After
from ..exceptions import AppException
raise AppException(message="Task not found", status_code=404)
```

**`backend/app/routers/auth.py`** — 1 raise:
```python
# Before
raise HTTPException(status_code=500, detail="Internal server error")

# After
from ..exceptions import AppException
raise AppException(message="Internal server error", status_code=500)
```

The `except HTTPException: raise` pattern in `routers/auth.py` changes to `except AppException: raise` since the auth utilities will now raise `AppException`.

## Data Models

### Error Response Body

```json
{
  "message": "string",
  "status": 0,
  "data": []
}
```

### Field Error Entry (within `data`)

```json
{
  "location": "body.email",
  "message": "Invalid email format: must contain exactly one '@' character"
}
```

### Example: Validation Error Response

```json
{
  "message": "Validation failed",
  "status": 422,
  "data": [
    {
      "location": "body.email",
      "message": "Invalid email format: must contain exactly one '@' character"
    },
    {
      "location": "body.password",
      "message": "String should have at least 8 characters"
    }
  ]
}
```

### Example: Not Found Response

```json
{
  "message": "Task not found",
  "status": 404,
  "data": []
}
```

## Error Handling Strategy

| Error Origin | Exception Type | Handler | Status Code |
|---|---|---|---|
| Application logic (auth, CRUD) | `AppException` | `app_exception_handler` | From exception |
| Third-party or framework code | `HTTPException` | `http_exception_handler` | From exception |
| Request body/params validation | `RequestValidationError` | `validation_exception_handler` | 422 |
| Unexpected failures | `Exception` | `generic_exception_handler` | 500 |

Handler resolution order is determined by specificity — FastAPI matches the most specific exception class first.

## File Changes Summary

| File | Action |
|------|--------|
| `backend/app/exceptions.py` | **New** — `AppException` class |
| `backend/app/schemas/error.py` | **New** — `ErrorResponse`, `FieldError` schemas |
| `backend/app/main.py` | **Modify** — Register 4 exception handlers |
| `backend/app/auth/utils.py` | **Modify** — Replace `HTTPException` with `AppException` |
| `backend/app/routers/tasks.py` | **Modify** — Replace `HTTPException` with `AppException` |
| `backend/app/routers/auth.py` | **Modify** — Replace `HTTPException` with `AppException` |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Error response structure invariant

For any exception raised during request processing (whether `AppException`, `HTTPException`, `RequestValidationError`, or unhandled `Exception`), the response body SHALL contain exactly three top-level keys — `message` (non-empty string), `status` (integer), and `data` (array) — with no additional keys.

**Validates: Requirements 1.1, 1.2**

### Property 2: Status code consistency

For any error response produced by the application, the HTTP response status code SHALL equal the value of the `status` field in the response body.

**Validates: Requirements 1.3, 1.5**

### Property 3: Custom exception round-trip fidelity

For any `AppException` constructed with message M, status_code S, and data D (or default empty list), when the exception is handled by the global handler, the response body SHALL contain `message` equal to M, `status` equal to S, and `data` equal to D.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

### Property 4: HTTPException handler formatting

For any `HTTPException` with detail string D and status_code S, when the exception is handled by the global handler, the response body SHALL contain `message` equal to D, `status` equal to S, and `data` equal to an empty array.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 5: Validation error field mapping

For any `RequestValidationError` containing N individual field validation failures, the response body SHALL have `status` equal to 422 and `data` containing exactly N entries, where each entry includes a `location` string (derived from the error's `loc` tuple) and a `message` string (the error's `msg` value).

**Validates: Requirements 4.1, 4.2, 4.4, 4.5**

### Property 6: Unhandled exception fallback

For any `Exception` that is not an `AppException`, `HTTPException`, or `RequestValidationError`, when raised during request processing, the response body SHALL contain `message` equal to "Internal server error", `status` equal to 500, and `data` equal to an empty array.

**Validates: Requirements 6.1, 6.2, 6.3**
