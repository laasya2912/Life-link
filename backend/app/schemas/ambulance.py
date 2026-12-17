from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from app.models.ambulance import (
    AmbulanceType,
    AmbulanceStatus
)


class AmbulanceCreate(BaseModel):

    vehicle_number: str = Field(
        min_length=3,
        max_length=30
    )

    ambulance_name: str = Field(
        min_length=3,
        max_length=100
    )

    ambulance_type: AmbulanceType = AmbulanceType.BASIC

    driver_id: UUID | None = None

    paramedic_id: UUID | None = None

    latitude: float | None = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: float | None = Field(
        default=None,
        ge=-180,
        le=180
    )

    equipment: list[str] = Field(default_factory=list)

    contact_number: str | None = Field(
        default=None,
        max_length=15
    )


class AmbulanceStatusUpdate(BaseModel):

    status: AmbulanceStatus


class AmbulanceLocationUpdate(BaseModel):

    latitude: float = Field(ge=-90, le=90)

    longitude: float = Field(ge=-180, le=180)


class AmbulanceResponse(BaseModel):

    id: UUID

    vehicle_number: str

    ambulance_name: str

    ambulance_type: AmbulanceType

    status: AmbulanceStatus

    driver_id: UUID | None

    paramedic_id: UUID | None

    latitude: float | None

    longitude: float | None

    equipment: list[str]

    contact_number: str | None

    current_incident_id: UUID | None

    is_active: bool

    is_simulated: bool

    last_location_update: datetime | None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)