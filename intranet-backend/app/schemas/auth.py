from pydantic import BaseModel, EmailStr, field_validator
import re

class RegisterRequest(BaseModel):
    email: EmailStr
    name: str
    password: str

    @field_validator("email")
    @classmethod
    def company_email_only(cls, v):
        if not v.lower().endswith("@qualitykiosk.com"):
            raise ValueError("Email must end with @qualitykiosk.com")
        return v

    @field_validator("password")
    @classmethod
    def password_policy(cls, v):
        # min 6 + at least 1 special character
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        if not re.search(r"[!@#$%^&*()_\-+=\[\]{};:'\",.<>/?\\|`~]", v):
            raise ValueError("Password must contain at least 1 special character")
        return v

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AuthResponse(BaseModel):
    ok: bool
    user: dict
