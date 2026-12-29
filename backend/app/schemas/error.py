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
