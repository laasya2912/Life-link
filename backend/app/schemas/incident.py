from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from app.models.incident import (
    EmergencyType,
    IncidentStatus
)


class SOSCreate(BaseModel):

    emergency_type: EmergencyType

    latitude: float = Field(ge=-90, le=90)

    longitude: float = Field(ge=-180, le=180)

    location_accuracy: float | None = Field(
        default=None,
        ge=0
    )

    location_address: str | None = Field(
        default=None,
        max_length=500
    )

    description: str | None = Field(
        default=None,
        max_length=2000
    )

    auto_detected: bool = False

    is_self: bool = True


class IncidentCancel(BaseModel):

    cancellation_reason: str = Field(
        min_length=3,
        max_length=500
    )


class IncidentResponse(BaseModel):

    id: UUID
    reported_by: UUID
    patient_id: UUID | None

    emergency_type: EmergencyType
    status: IncidentStatus

    latitude: float
    longitude: float
    location_accuracy: float | None
    location_address: str | None

    description: str | None
    severity: str

    auto_detected: bool
    is_simulated: bool

    cancellation_reason: str | None

    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)