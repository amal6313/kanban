from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth.utils import (
    authenticate_user,
    create_access_token,
    create_refresh_token,
)
from ..database import get_db
from ..exceptions import AppException
from ..schemas.auth import LoginRequest, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(
    credentials: LoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Authenticate user and return JWT access and refresh tokens."""
    try:
        user = authenticate_user(credentials.email, credentials.password, db)
    except AppException:
        raise
    except Exception:
        raise AppException(
            message="Internal server error",
            status_code=500,
        )

    access_token = create_access_token(data={"sub": str(user.id)})
    refresh_token = create_refresh_token(data={"sub": str(user.id)})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )
