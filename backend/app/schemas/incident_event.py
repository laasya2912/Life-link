from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.models.incident import IncidentStatus


class IncidentEventResponse(BaseModel):

    id: UUID
    incident_id: UUID
    performed_by: UUID | None

    event_type: str
    title: str
    description: str | None

    previous_status: str | None
    new_status: str | None

    event_data: dict

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TimelineResponse(BaseModel):

    incident_id: UUID

    current_status: IncidentStatus

    started_at: datetime

    elapsed_seconds: int

    elapsed_minutes: float

    remaining_seconds: int

    remaining_minutes: float

    golden_hour_exceeded: bool

    is_active: bool

    total_events: int

    events: list[IncidentEventResponse]