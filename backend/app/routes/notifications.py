from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User, UserRole
from app.models.incident import Incident
from app.models.incident_event import IncidentEvent


router = APIRouter(
    prefix="/api/notifications",
    tags=["Emergency Notifications"]
)


@router.get("/")
def get_notifications(
    limit: int = Query(default=20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    query = db.query(IncidentEvent).join(
        Incident,
        IncidentEvent.incident_id == Incident.id
    )

    if user.role not in [
        UserRole.ADMIN,
        UserRole.EMERGENCY_COORDINATOR
    ]:

        query = query.filter(
            Incident.reported_by == user.id
        )

    events = query.order_by(
        IncidentEvent.created_at.desc()
    ).limit(limit).all()

    return {
        "total": len(events),
        "notifications": [
            {
                "id": event.id,
                "incident_id": event.incident_id,
                "title": event.title,
                "event_type": event.event_type,
                "status": event.new_status,
                "timestamp": event.created_at
            }
            for event in events
        ],
        "delivery_type": "in_app"
    }