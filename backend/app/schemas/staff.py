from typing import Literal
from pydantic import BaseModel, EmailStr, Field


class StaffRegister(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=100
    )

    email: EmailStr

    phone: str = Field(
        pattern=r"^\+91[6-9][0-9]{9}$"
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )

    role: Literal[
        "ambulance_driver",
        "paramedic",
        "hospital_staff",
        "emergency_coordinator"
    ]


class StaffApproval(BaseModel):

    approved: bool