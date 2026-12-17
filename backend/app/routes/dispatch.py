from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.core.dependencies import require_roles

from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus
from app.models.ambulance import Ambulance, AmbulanceStatus
from app.models.emergency_workflow import EmergencyWorkflow

from app.services.event_service import log_event


router = APIRouter(
    prefix="/api/dispatch",
    tags=["Ambulance Dispatch"]
)


driver_access = require_roles(
    UserRole.AMBULANCE_DRIVER
)

manager_access = require_roles(
    UserRole.ADMIN,
    UserRole.EMERGENCY_COORDINATOR
)


# ==============================
# REQUEST SCHEMAS
# ==============================

class DispatchRejection(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


class DispatchReassignment(BaseModel):
    ambulance_id: UUID


# ==============================
# HELPER FUNCTIONS
# ==============================

def get_incident(db, incident_id):

    incident = db.query(Incident).filter(
        Incident.id == incident_id
    ).with_for_update().first()

    if not incident:
        raise HTTPException(404, "Incident not found")

    if not incident.is_simulated:
        raise HTTPException(
            403,
            "Only simulated incidents supported"
        )

    return incident


def get_workflow(db, incident_id):

    workflow = db.query(EmergencyWorkflow).filter(
        EmergencyWorkflow.incident_id == incident_id
    ).first()

    if not workflow:
        raise HTTPException(404, "Workflow not found")

    return workflow


def get_driver_assignment(db, incident, user):

    workflow = get_workflow(db, incident.id)

    ambulance = db.query(Ambulance).filter(
        Ambulance.id == workflow.ambulance_id
    ).with_for_update().first()

    if not ambulance:
        raise HTTPException(404, "Ambulance not found")

    if ambulance.driver_id != user.id:
        raise HTTPException(403, "Access denied")

    if (
        ambulance.current_incident_id != incident.id
        or not ambulance.is_active
        or not ambulance.is_simulated
        or ambulance.status != AmbulanceStatus.ASSIGNED
    ):
        raise HTTPException(
            409,
            "Invalid ambulance assignment"
        )

    return ambulance


# ==============================
# 1. DRIVER REQUESTS
# ==============================

@router.get("/my-requests")
def my_requests(
    user: User = Depends(driver_access),
    db: Session = Depends(get_db)
):

    ambulance = db.query(Ambulance).filter(
        Ambulance.driver_id == user.id,
        Ambulance.is_active == True,
        Ambulance.is_simulated == True,
        Ambulance.status == AmbulanceStatus.ASSIGNED
    ).first()

    if not ambulance or not ambulance.current_incident_id:
        return {"requests": []}

    incident = db.get(
        Incident,
        ambulance.current_incident_id
    )

    if (
        not incident
        or not incident.is_simulated
        or incident.status != IncidentStatus.AMBULANCE_ASSIGNED
    ):
        return {"requests": []}

    workflow = get_workflow(db, incident.id)

    if workflow.ambulance_id != ambulance.id:
        return {"requests": []}

    return {
        "requests": [
            {
                "incident_id": incident.id,
                "emergency_type": incident.emergency_type.value,
                "status": incident.status.value,
                "latitude": incident.latitude,
                "longitude": incident.longitude,
                "severity": incident.severity,
                "ambulance_id": ambulance.id,
                "created_at": incident.created_at,
                "is_simulated": True
            }
        ]
    }


# ==============================
# 2. ACCEPT DISPATCH
# ==============================

@router.patch("/{incident_id}/accept")
def accept_dispatch(
    incident_id: UUID,
    user: User = Depends(driver_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    if incident.status != IncidentStatus.AMBULANCE_ASSIGNED:
        raise HTTPException(
            409,
            "Incident is not awaiting driver acceptance"
        )

    ambulance = get_driver_assignment(
        db, incident, user
    )

    previous_status = incident.status.value

    incident.status = IncidentStatus.AMBULANCE_EN_ROUTE

    ambulance.status = AmbulanceStatus.EN_ROUTE

    log_event(
        db=db,
        incident_id=incident.id,
        performed_by=user.id,
        event_type="ambulance_accepted",
        title="Driver Accepted Emergency Request",
        previous_status=previous_status,
        new_status=incident.status.value
    )

    db.commit()

    return {
        "incident_id": incident.id,
        "ambulance_id": ambulance.id,
        "status": incident.status.value,
        "message": "Emergency request accepted",
        "is_simulated": True
    }


# ==============================
# 3. REJECT DISPATCH
# ==============================

@router.patch("/{incident_id}/reject")
def reject_dispatch(
    incident_id: UUID,
    data: DispatchRejection,
    user: User = Depends(driver_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    if incident.status != IncidentStatus.AMBULANCE_ASSIGNED:
        raise HTTPException(
            409,
            "Incident cannot be rejected at this stage"
        )

    ambulance = get_driver_assignment(
        db, incident, user
    )

    previous_status = incident.status.value

    ambulance.status = AmbulanceStatus.AVAILABLE

    ambulance.current_incident_id = None

    incident.status = IncidentStatus.SOS_TRIGGERED

    log_event(
        db=db,
        incident_id=incident.id,
        performed_by=user.id,
        event_type="ambulance_rejected",
        title="Driver Rejected Emergency Request",
        description=data.reason,
        previous_status=previous_status,
        new_status=incident.status.value,
        event_data={
            "ambulance_id": str(ambulance.id)
        }
    )

    db.commit()

    return {
        "incident_id": incident.id,
        "status": incident.status.value,
        "message": "Request rejected. Reassignment required.",
        "is_simulated": True
    }


# ==============================
# 4. REASSIGN AMBULANCE
# ==============================

@router.patch("/{incident_id}/reassign")
def reassign_ambulance(
    incident_id: UUID,
    data: DispatchReassignment,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    if incident.status != IncidentStatus.SOS_TRIGGERED:
        raise HTTPException(
            409,
            "Incident is not awaiting reassignment"
        )

    workflow = get_workflow(db, incident.id)

    previous_ambulance_id = workflow.ambulance_id

    if previous_ambulance_id == data.ambulance_id:
        raise HTTPException(
            409,
            "Select a different ambulance"
        )

    ambulance = db.query(Ambulance).filter(
        Ambulance.id == data.ambulance_id
    ).with_for_update().first()

    if not ambulance:
        raise HTTPException(404, "Ambulance not found")

    if (
        ambulance.status != AmbulanceStatus.AVAILABLE
        or ambulance.current_incident_id is not None
        or not ambulance.is_active
        or not ambulance.is_simulated
    ):
        raise HTTPException(
            409,
            "Selected ambulance is unavailable"
        )

    driver = (
        db.get(User, ambulance.driver_id)
        if ambulance.driver_id
        else None
    )

    if (
        not driver
        or driver.role != UserRole.AMBULANCE_DRIVER
        or not driver.is_active
        or not driver.is_verified
    ):
        raise HTTPException(
            409,
            "Approved driver required"
        )

    previous_status = incident.status.value

    workflow.ambulance_id = ambulance.id

    workflow.assigned_at = datetime.now(timezone.utc)

    ambulance.current_incident_id = incident.id

    ambulance.status = AmbulanceStatus.ASSIGNED

    incident.status = IncidentStatus.AMBULANCE_ASSIGNED

    log_event(
        db=db,
        incident_id=incident.id,
        performed_by=user.id,
        event_type="ambulance_reassigned",
        title="Alternative Ambulance Assigned",
        previous_status=previous_status,
        new_status=incident.status.value,
        event_data={
            "previous_ambulance_id": str(previous_ambulance_id),
            "new_ambulance_id": str(ambulance.id)
        }
    )

    db.commit()

    return {
        "incident_id": incident.id,
        "ambulance_id": ambulance.id,
        "status": incident.status.value,
        "message": "Ambulance reassigned successfully",
        "is_simulated": True
    }