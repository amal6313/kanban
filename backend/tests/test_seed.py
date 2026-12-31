"""Unit tests for the default-user seeder, using an in-memory SQLite database."""
from __future__ import annotations

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.auth.utils import verify_password
from app.database import Base
from app.models.task import Task  # noqa: F401  (registers the table)
from app.models.user import User
from app.seed import DEFAULT_USER_EMAIL, DEFAULT_USER_PASSWORD, seed_default_user


@pytest.fixture()
def db():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(bind=engine)
    with Session(engine) as session:
        yield session


def test_seeds_user_that_can_log_in(db: Session) -> None:
    assert seed_default_user(db) is True
    user = db.query(User).filter(User.email == DEFAULT_USER_EMAIL).one()
    assert user.is_active
    assert user.hashed_password != DEFAULT_USER_PASSWORD
    assert verify_password(DEFAULT_USER_PASSWORD, user.hashed_password)


def test_second_run_does_not_create_or_change_the_user(db: Session) -> None:
    seed_default_user(db)
    user = db.query(User).one()
    user.hashed_password = "changed-by-someone"
    db.commit()

    assert seed_default_user(db) is False
    assert db.query(User).count() == 1
    assert db.query(User).one().hashed_password == "changed-by-someone"


@pytest.mark.parametrize("value", ["false", "FALSE", "0", "no"])
def test_can_be_turned_off(db: Session, monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("SEED_DEFAULT_USER", value)
    assert seed_default_user(db) is False
    assert db.query(User).count() == 0
