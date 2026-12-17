from datetime import date, datetime
from uuid import UUID
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


BloodGroup = Literal[
    "A+", "A-", "B+", "B-",
    "AB+", "AB-", "O+", "O-",
    "Unknown"
]


class EmergencyContact(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    relationship: str = Field(min_length=2, max_length=50)
    phone: str = Field(min_length=7, max_length=15)


class MedicalProfileCreate(BaseModel):
    date_of_birth: date | None = None
    blood_group: BloodGroup | None = None

    allergies: list[str] = Field(default_factory=list)

    medical_conditions: list[str] = Field(
        default_factory=list
    )

    current_medications: list[str] = Field(
        default_factory=list
    )

    previous_surgeries: list[str] = Field(
        default_factory=list
    )

    emergency_contacts: list[EmergencyContact] = Field(
        default_factory=list
    )

    preferred_hospital: str | None = Field(
        default=None, max_length=200
    )

    medical_notes: str | None = None

    emergency_sharing_enabled: bool = False


class MedicalProfileResponse(MedicalProfileCreate):
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)