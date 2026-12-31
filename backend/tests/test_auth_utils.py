"""Unit tests for app.auth.utils. No database connection is opened."""
from __future__ import annotations

from datetime import timedelta

import pytest
from jose import JWTError, jwt

from app.auth import utils


def test_hash_password_is_not_plaintext_and_verifies() -> None:
    hashed = utils.hash_password("correct horse")
    assert hashed != "correct horse"
    assert utils.verify_password("correct horse", hashed)


def test_verify_password_rejects_wrong_password() -> None:
    hashed = utils.hash_password("correct horse")
    assert not utils.verify_password("battery staple", hashed)


def test_access_token_round_trip() -> None:
    token = utils.create_access_token({"sub": "42"})
    payload = utils.verify_token(token)
    assert payload["sub"] == "42"
    assert "exp" in payload
    assert "type" not in payload


def test_refresh_token_has_refresh_type() -> None:
    token = utils.create_refresh_token({"sub": "42"})
    assert utils.verify_token(token)["type"] == "refresh"


def test_expired_token_is_rejected() -> None:
    token = utils.create_access_token({"sub": "42"}, expires_delta=timedelta(seconds=-1))
    with pytest.raises(JWTError):
        utils.verify_token(token)


def test_token_signed_with_other_key_is_rejected() -> None:
    forged = jwt.encode({"sub": "42"}, "some-other-key", algorithm=utils.ALGORITHM)
    with pytest.raises(JWTError):
        utils.verify_token(forged)
