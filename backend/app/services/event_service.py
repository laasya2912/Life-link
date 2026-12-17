from uuid import UUID
from sqlalchemy.orm import Session

from app.models.incident_event import IncidentEvent


def log_event(
    db: Session,
    incident_id: UUID,
    event_type: str,
    title: str,
    performed_by: UUID | None = None,
    description: str | None = None,
    previous_status: str | None = None,
    new_status: str | None = None,
    event_data: dict | None = None
):

    event = IncidentEvent(
        incident_id=incident_id,
        performed_by=performed_by,
        event_type=event_type,
        title=title,
        description=description,
        previous_status=previous_status,
        new_status=new_status,
        event_data=event_data or {}
    )

    db.add(event)

    return event