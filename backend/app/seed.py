from __future__ import annotations

import os

from sqlalchemy.orm import Session

from .auth.utils import hash_password
from .models.user import User

# Development login created the first time the app starts.
# Set SEED_DEFAULT_USER=false to turn the seeder off (do this in production).
DEFAULT_USER_EMAIL = "user@yopmail.com"
DEFAULT_USER_PASSWORD = "Welcome@123"
DEFAULT_USER_NAME = "user"


def seed_default_user(db: Session) -> bool:
    """Create the default login if it does not exist yet.

    Returns True when a user was created. Never overwrites an existing user,
    so a changed password or a deactivated account is left alone.
    """
    if os.getenv("SEED_DEFAULT_USER", "true").strip().lower() in {"0", "false", "no"}:
        return False

    exists = db.query(User).filter(User.email == DEFAULT_USER_EMAIL).first()
    if exists is not None:
        return False

    db.add(
        User(
            username=DEFAULT_USER_NAME,
            email=DEFAULT_USER_EMAIL,
            hashed_password=hash_password(DEFAULT_USER_PASSWORD),
            role="user",
            is_active=True,
        )
    )
    db.commit()
    return True
