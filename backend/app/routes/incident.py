from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.incident import Incident, IncidentStatus
from app.services.event_service import log_event

from app.schemas.incident import (
    SOSCreate,
    IncidentCancel,
    IncidentResponse
)


router = APIRouter(
    prefix="/api/incidents",
    tags=["Emergency Incidents"]
)


# Trigger Emergency SOS
@router.post(
    "/sos",
    response_model=IncidentResponse,
    status_code=201
)
def trigger_sos(
    data: SOSCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # Serialize SOS creation for the same user
    db.query(User).filter(
        User.id == current_user.id
    ).with_for_update().first()

    # Prevent duplicate active incidents
    existing_incident = db.query(Incident).filter(
        Incident.reported_by == current_user.id,
        Incident.status.notin_([
            IncidentStatus.COMPLETED,
            IncidentStatus.CANCELLED
        ])
    ).first()

    if existing_incident:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "An active emergency already exists",
                "incident_id": str(existing_incident.id)
            }
        )

    incident = Incident(
        reported_by=current_user.id,
        patient_id=current_user.id if data.is_self else None,
        emergency_type=data.emergency_type,
        status=IncidentStatus.SOS_TRIGGERED,
        latitude=data.latitude,
        longitude=data.longitude,
        location_accuracy=data.location_accuracy,
        location_address=data.location_address,
        description=data.description,
        auto_detected=data.auto_detected,
        severity="unknown",
        is_simulated=True
    )

    db.add(incident)
    db.flush()

    log_event(
        db=db,
        incident_id=incident.id,
        performed_by=current_user.id,
        event_type="sos_triggered",
        title="Emergency SOS Triggered",
        description="Emergency incident successfully created",
        new_status=IncidentStatus.SOS_TRIGGERED.value,
        event_data={
            "emergency_type": incident.emergency_type.value,
            "auto_detected": incident.auto_detected
        }
    )

    db.commit()
    db.refresh(incident)

    return incident


# Get Own Emergency Incidents
@router.get(
    "/me",
    response_model=list[IncidentResponse]
)
def get_my_incidents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    incidents = db.query(Incident).filter(
        Incident.reported_by == current_user.id
    ).order_by(
        Incident.created_at.desc()
    ).all()

    return incidents


# Get Specific Incident
@router.get(
    "/{incident_id}",
    response_model=IncidentResponse
)
def get_incident(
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

    return incident


# Cancel Emergency SOS
@router.patch(
    "/{incident_id}/cancel",
    response_model=IncidentResponse
)
def cancel_incident(
    incident_id: UUID,
    data: IncidentCancel,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    incident = db.query(Incident).filter(
        Incident.id == incident_id,
        Incident.reported_by == current_user.id
    ).with_for_update().first()

    if not incident:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    if incident.status != IncidentStatus.SOS_TRIGGERED:
        raise HTTPException(
            status_code=400,
            detail="Incident cannot be cancelled at this stage"
        )

    previous_status = incident.status.value

    incident.status = IncidentStatus.CANCELLED

    incident.cancellation_reason = data.cancellation_reason

    incident.completed_at = datetime.now(timezone.utc)

    log_event(
        db=db,
        incident_id=incident.id,
        performed_by=current_user.id,
        event_type="incident_cancelled",
        title="Emergency Cancelled",
        description=data.cancellation_reason,
        previous_status=previous_status,
        new_status=IncidentStatus.CANCELLED.value
    )

    db.commit()
    db.refresh(incident)

    return incident