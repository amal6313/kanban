# Requirements Document

## Introduction

This feature standardizes all error responses across the MiniKanban backend API to use a consistent JSON structure containing a human-readable message, an HTTP status code, and an array of field-specific error details. This replaces the existing FastAPI default `{"detail": "..."}` format and the default Pydantic 422 validation error format with a unified response envelope.

## Glossary

- **Backend**: The MiniKanban FastAPI application serving the REST API on port 8000.
- **Error_Response**: The standardized JSON object returned for all error conditions, containing `message`, `status`, and `data` fields.
- **Custom_Exception**: A centralized Python exception class used throughout the Backend to raise application-level errors in the standardized format.
- **Global_Exception_Handler**: A FastAPI exception handler registered on the application instance that intercepts exceptions and formats them into the Error_Response structure.
- **Validation_Error**: A Pydantic RequestValidationError raised when incoming request data fails schema validation.
- **Field_Error**: An individual entry in the `data` array describing a validation failure for a specific request field.

## Requirements

### Requirement 1: Standardized Error Response Structure

**User Story:** As an API consumer, I want all error responses to follow a consistent structure, so that I can implement uniform error handling logic on the client side.

#### Acceptance Criteria

1. WHEN an error occurs, THE Backend SHALL return a JSON response body containing exactly three top-level keys: `message` (string), `status` (integer), and `data` (array).
2. THE Backend SHALL set the `message` field to a human-readable description of the error.
3. THE Backend SHALL set the `status` field to the HTTP status code of the response.
4. THE Backend SHALL set the `data` field to an empty array when there are no field-specific errors.
5. THE Backend SHALL set the HTTP response status code to match the value in the `status` field.

### Requirement 2: Custom Exception Class

**User Story:** As a backend developer, I want a centralized custom exception class, so that I can raise structured errors consistently across all routers and utilities.

#### Acceptance Criteria

1. THE Backend SHALL provide a Custom_Exception class that accepts a message string and an HTTP status code.
2. THE Backend SHALL allow the Custom_Exception class to optionally accept a list of field-specific error details for the `data` field.
3. WHEN a Custom_Exception is raised without field-specific error details, THE Backend SHALL default the `data` field to an empty array.
4. WHEN a Custom_Exception is raised, THE Global_Exception_Handler SHALL catch the exception and return an Error_Response with the corresponding message, status, and data values.

### Requirement 3: Global Exception Handler for HTTPException

**User Story:** As an API consumer, I want existing HTTPException-based errors to also use the new format, so that all errors are uniformly structured regardless of their origin.

#### Acceptance Criteria

1. WHEN a FastAPI HTTPException is raised, THE Global_Exception_Handler SHALL catch the exception and return an Error_Response.
2. THE Global_Exception_Handler SHALL set the `message` field to the HTTPException detail value.
3. THE Global_Exception_Handler SHALL set the `status` field to the HTTPException status_code value.
4. THE Global_Exception_Handler SHALL set the `data` field to an empty array for HTTPException errors.

### Requirement 4: Pydantic Validation Error Reformatting

**User Story:** As an API consumer, I want Pydantic validation errors to use the same error format with individual field errors in the `data` array, so that I can display field-level feedback in the UI.

#### Acceptance Criteria

1. WHEN a Validation_Error is raised by Pydantic schema validation, THE Global_Exception_Handler SHALL catch the error and return an Error_Response.
2. THE Global_Exception_Handler SHALL set the `status` field to 422 for Validation_Error responses.
3. THE Global_Exception_Handler SHALL set the `message` field to a summary description indicating validation failure.
4. THE Global_Exception_Handler SHALL populate the `data` array with one Field_Error entry per individual validation failure.
5. THE Backend SHALL include the field location path and the error message in each Field_Error entry within the `data` array.

### Requirement 5: Migration of Existing Error Raises

**User Story:** As a backend developer, I want all existing HTTPException raises replaced with the Custom_Exception, so that the codebase uses a single consistent error-raising mechanism.

#### Acceptance Criteria

1. WHEN an authentication failure occurs in the auth utilities, THE Backend SHALL raise a Custom_Exception with status 401 and an appropriate error message.
2. WHEN a resource is not found in a task route handler, THE Backend SHALL raise a Custom_Exception with status 404 and a descriptive error message.
3. WHEN an internal server error occurs in a route handler, THE Backend SHALL raise a Custom_Exception with status 500 and a descriptive error message.
4. THE Backend SHALL remove all direct usage of FastAPI HTTPException for application-level error handling in routers and auth utilities.

### Requirement 6: Unhandled Exception Fallback

**User Story:** As an API consumer, I want unexpected server errors to also follow the standard format, so that my client never receives an unstructured error response from the Backend.

#### Acceptance Criteria

1. IF an unhandled exception occurs that is not a Custom_Exception, HTTPException, or Validation_Error, THEN THE Global_Exception_Handler SHALL return an Error_Response with status 500.
2. IF an unhandled exception occurs, THEN THE Global_Exception_Handler SHALL set the `message` field to "Internal server error".
3. IF an unhandled exception occurs, THEN THE Global_Exception_Handler SHALL set the `data` field to an empty array.
