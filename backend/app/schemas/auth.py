from pydantic import BaseModel, Field, field_validator


class LoginRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Email field is required")
        parts = v.split("@")
        if len(parts) != 2:
            raise ValueError(
                "Invalid email format: must contain exactly one '@' character"
            )
        local, domain = parts
        if not local:
            raise ValueError(
                "Invalid email format: local part (before '@') must not be empty"
            )
        if not domain:
            raise ValueError(
                "Invalid email format: domain part (after '@') must not be empty"
            )
        return v

    @field_validator("password")
    @classmethod
    def validate_password_not_empty(cls, v: str) -> str:
        if not v:
            raise ValueError("Password field is required")
        return v


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
