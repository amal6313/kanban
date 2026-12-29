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
