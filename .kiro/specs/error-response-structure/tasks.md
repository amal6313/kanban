# Implementation Plan: Standardized Error Response Structure

## Overview

Implement a unified error response envelope for the MiniKanban backend so every error returns a consistent `{message, status, data}` JSON structure. This involves creating new exception infrastructure, registering global handlers, and migrating existing error raises.

## Tasks

- [x] 1. Create exception infrastructure
  - [x] 1.1 Create `backend/app/exceptions.py` with AppException class
    - Define `AppException(Exception)` accepting `message: str`, `status_code: int`, and optional `data: list`
    - Default `data` to empty list when not provided
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 1.2 Create `backend/app/schemas/error.py` with error response models
    - Define `FieldError` Pydantic model with `location: str` and `message: str` fields
    - Define `ErrorResponse` Pydantic model with `message: str`, `status: int`, and `data: list[FieldError]` fields
    - _Requirements: 1.1, 4.5_

- [x] 2. Register global exception handlers
  - [x] 2.1 Modify `backend/app/main.py` to register all four exception handlers
    - Import `AppException`, `HTTPException`, `RequestValidationError`
    - Implement `app_exception_handler` — maps AppException fields to ErrorResponse
    - Implement `http_exception_handler` — maps HTTPException detail/status_code, data=[]
    - Implement `validation_exception_handler` — status 422, message "Validation failed", data from error loc/msg
    - Implement `generic_exception_handler` — status 500, message "Internal server error", data=[]
    - Register all handlers with `app.add_exception_handler()`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 6.1, 6.2, 6.3_

- [ ] 3. Checkpoint
  - Ensure the application starts without import errors. Ask the user if questions arise.

- [x] 4. Migrate existing error raises
  - [x] 4.1 Modify `backend/app/auth/utils.py` — replace HTTPException with AppException
    - Replace 3 `raise HTTPException(...)` calls in `authenticate_user` with `raise AppException(...)`
    - Update import: remove `HTTPException`, add `from ..exceptions import AppException`
    - _Requirements: 5.1, 5.4_

  - [x] 4.2 Modify `backend/app/routers/tasks.py` — replace HTTPException with AppException
    - Replace 3 `raise HTTPException(status_code=404, detail="Task not found")` with `raise AppException(message="Task not found", status_code=404)`
    - Update import: remove `HTTPException`, add `from ..exceptions import AppException`
    - _Requirements: 5.2, 5.4_

  - [x] 4.3 Modify `backend/app/routers/auth.py` — replace HTTPException with AppException
    - Change `except HTTPException: raise` to `except AppException: raise`
    - Replace `raise HTTPException(status_code=500, detail="Internal server error")` with `raise AppException(message="Internal server error", status_code=500)`
    - Update import: remove `HTTPException`, add `from ..exceptions import AppException`
    - _Requirements: 5.3, 5.4_

- [ ] 5. Checkpoint
  - Ensure all tests pass and the application starts correctly. Ask the user if questions arise.

- [ ] 6. Write tests for error response structure
  - [ ]* 6.1 Write property test for error response structure invariant
    - **Property 1: Error response structure invariant**
    - Verify any exception type produces a response with exactly three keys: `message` (non-empty string), `status` (integer), `data` (array)
    - **Validates: Requirements 1.1, 1.2**

  - [ ]* 6.2 Write property test for status code consistency
    - **Property 2: Status code consistency**
    - Verify the HTTP response status code equals the `status` field in the response body
    - **Validates: Requirements 1.3, 1.5**

  - [ ]* 6.3 Write property test for custom exception round-trip fidelity
    - **Property 3: Custom exception round-trip fidelity**
    - Verify AppException(message=M, status_code=S, data=D) produces response with matching fields
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**

  - [ ]* 6.4 Write property test for HTTPException handler formatting
    - **Property 4: HTTPException handler formatting**
    - Verify HTTPException(detail=D, status_code=S) produces response with message=D, status=S, data=[]
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

  - [ ]* 6.5 Write property test for validation error field mapping
    - **Property 5: Validation error field mapping**
    - Verify RequestValidationError with N failures produces status=422, data with N entries containing location and message
    - **Validates: Requirements 4.1, 4.2, 4.4, 4.5**

  - [ ]* 6.6 Write property test for unhandled exception fallback
    - **Property 6: Unhandled exception fallback**
    - Verify any unhandled Exception produces message="Internal server error", status=500, data=[]
    - **Validates: Requirements 6.1, 6.2, 6.3**

- [x] 7. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- The implementation language is Python (FastAPI backend)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["4.1", "4.2", "4.3"] },
    { "id": 3, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5", "6.6"] }
  ]
}
```
