from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, ConfigDict

from app.models.user import UserRole


class UserRegister(BaseModel):

    full_name: str = Field(min_length=2, max_length=100)

    email: EmailStr

    phone: str = Field(
        pattern=r"^\+91[6-9][0-9]{9}$"
    )

    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):

    identifier: str = Field(min_length=3, max_length=255)

    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):

    id: UUID
    full_name: str
    email: EmailStr
    phone: str | None
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):

    access_token: str
    token_type: str = "bearer"
    user: UserResponse