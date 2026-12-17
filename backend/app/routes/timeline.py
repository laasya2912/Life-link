from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.incident import Incident, IncidentStatus
from app.models.incident_event import IncidentEvent

from app.schemas.incident_event import TimelineResponse


router = APIRouter(
    prefix="/api/incidents",
    tags=["Golden Hour Timeline"]
)


@router.get(
    "/{incident_id}/timeline",
    response_model=TimelineResponse
)
def get_incident_timeline(
    incident_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    incident = db.query(Incident).filter(
        Incident.id == incident_id,
        Incident.reported_by == current_user.id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    events = db.query(IncidentEvent).filter(
        IncidentEvent.incident_id == incident_id
    ).order_by(
        IncidentEvent.created_at.asc(),
        IncidentEvent.id.asc()
    ).all()

    is_active = incident.status not in [
        IncidentStatus.COMPLETED,
        IncidentStatus.CANCELLED
    ]

    if is_active:
        end_time = datetime.now(timezone.utc)
    else:
        end_time = incident.completed_at or incident.updated_at

    elapsed_seconds = max(
        0,
        int(
            (end_time - incident.created_at).total_seconds()
        )
    )

    golden_hour_seconds = 3600

    remaining_seconds = max(
        0,
        golden_hour_seconds - elapsed_seconds
    )

    return {
        "incident_id": incident.id,
        "current_status": incident.status,
        "started_at": incident.created_at,
        "elapsed_seconds": elapsed_seconds,
        "elapsed_minutes": round(elapsed_seconds / 60, 2),
        "remaining_seconds": remaining_seconds,
        "remaining_minutes": round(remaining_seconds / 60, 2),
        "golden_hour_exceeded": elapsed_seconds >= 3600,
        "is_active": is_active,
        "total_events": len(events),
        "events": events
    }