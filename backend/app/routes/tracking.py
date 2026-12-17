from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus
from app.models.ambulance import Ambulance
from app.models.hospital import Hospital
from app.models.emergency_workflow import EmergencyWorkflow
from app.models.incident_event import IncidentEvent


router = APIRouter(
    prefix="/api/tracking",
    tags=["Live Emergency Tracking"]
)


@router.get("/{incident_id}")
def track_emergency(
    incident_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    incident = db.get(Incident, incident_id)

    if not incident:
        raise HTTPException(404, "Incident not found")

    is_manager = user.role in [
        UserRole.ADMIN,
        UserRole.EMERGENCY_COORDINATOR
    ]

    if not is_manager and incident.reported_by != user.id:
        raise HTTPException(403, "Access denied")

    workflow = db.query(EmergencyWorkflow).filter(
        EmergencyWorkflow.incident_id == incident_id
    ).first()

    ambulance = None
    hospital = None

    if workflow:

        ambulance = db.get(
            Ambulance,
            workflow.ambulance_id
        )

        if workflow.hospital_id:
            hospital = db.get(
                Hospital,
                workflow.hospital_id
            )

    is_active = incident.status not in [
        IncidentStatus.COMPLETED,
        IncidentStatus.CANCELLED
    ]

    end_time = (
        datetime.now(timezone.utc)
        if is_active
        else incident.completed_at or incident.updated_at
    )

    elapsed = max(
        0,
        int(
            (end_time - incident.created_at).total_seconds()
        )
    )

    remaining = max(0, 3600 - elapsed)

    events = db.query(IncidentEvent).filter(
        IncidentEvent.incident_id == incident_id
    ).order_by(
        IncidentEvent.created_at.asc(),
        IncidentEvent.id.asc()
    ).all()

    ambulance_data = None

    if (
        ambulance
        and is_active
        and ambulance.current_incident_id == incident.id
    ):
        ambulance_data = {
            "id": ambulance.id,
            "name": ambulance.ambulance_name,
            "vehicle_number": ambulance.vehicle_number,
            "latitude": ambulance.latitude,
            "longitude": ambulance.longitude,
            "status": ambulance.status.value,
            "last_location_update": ambulance.last_location_update
        }

    return {
        "incident_id": incident.id,
        "emergency_type": incident.emergency_type.value,
        "status": incident.status.value,
        "severity": incident.severity,
        "is_active": is_active,
        "is_simulated": incident.is_simulated,

        "patient_location": {
            "latitude": incident.latitude,
            "longitude": incident.longitude,
            "address": incident.location_address
        },

        "ambulance": ambulance_data,

        "hospital": {
            "id": hospital.id,
            "name": hospital.name,
            "latitude": hospital.latitude,
            "longitude": hospital.longitude,
            "accepted": workflow.hospital_accepted
        } if hospital else None,

        "golden_hour": {
            "elapsed_seconds": elapsed,
            "elapsed_minutes": round(elapsed / 60, 2),
            "remaining_seconds": remaining,
            "remaining_minutes": round(remaining / 60, 2),
            "progress_percentage": round(
                min(100, elapsed / 3600 * 100), 2
            ),
            "exceeded": elapsed >= 3600
        },

        "timeline": [
            {
                "id": event.id,
                "title": event.title,
                "status": event.new_status,
                "timestamp": event.created_at
            }
            for event in events
        ]
    }