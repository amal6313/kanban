"""Create or reset the Playwright test user in the app database.

The app has no registration endpoint, so the e2e suite inserts its user directly.
Reads E2E_USER_EMAIL and E2E_USER_PASSWORD from the environment and DATABASE_URL
through app.database. Prints nothing secret.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

from app.auth.utils import hash_password  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.models.task import Task  # noqa: E402,F401  (registers the table for create_all)
from app.models.user import User  # noqa: E402


def main() -> None:
    email = os.getenv("E2E_USER_EMAIL", "").strip().lower()
    password = os.getenv("E2E_USER_PASSWORD", "")
    if not email or len(password) < 8:
        sys.exit("E2E_USER_EMAIL and E2E_USER_PASSWORD (8+ characters) must be set.")

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(username=email.split("@")[0], email=email, hashed_password="")
            db.add(user)
        user.hashed_password = hash_password(password)
        user.is_active = True
        db.commit()
    print(f"Seeded e2e user {email}")


if __name__ == "__main__":
    main()
