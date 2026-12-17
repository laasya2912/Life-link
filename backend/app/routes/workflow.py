from uuid import UUID
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles

from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus
from app.models.ambulance import Ambulance, AmbulanceStatus
from app.models.hospital import Hospital
from app.models.emergency_workflow import EmergencyWorkflow

from app.services.event_service import log_event


router = APIRouter(
    prefix="/api/workflow",
    tags=["Emergency Response Workflow"]
)


manager_access = require_roles(
    UserRole.ADMIN,
    UserRole.EMERGENCY_COORDINATOR
)


# ==============================
# REQUEST SCHEMAS
# ==============================

class AmbulanceAssignment(BaseModel):
    ambulance_id: UUID


class PatientAssessment(BaseModel):
    severity: Literal["low", "moderate", "high", "critical"]
    consciousness: str = Field(max_length=100)
    breathing: str = Field(max_length=100)
    injuries: list[str] = Field(default_factory=list)
    observations: str = Field(default="", max_length=2000)

    heart_rate: int | None = Field(default=None, ge=0, le=300)
    systolic_bp: int | None = Field(default=None, ge=0, le=300)
    diastolic_bp: int | None = Field(default=None, ge=0, le=200)
    spo2: float | None = Field(default=None, ge=0, le=100)
    respiratory_rate: int | None = Field(default=None, ge=0, le=150)
    temperature: float | None = Field(default=None, ge=20, le=50)

class HospitalSelection(BaseModel):
    hospital_id: UUID


class HandoverData(BaseModel):
    notes: str = Field(min_length=3, max_length=2000)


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


def require_status(incident, expected):

    if incident.status != expected:
        raise HTTPException(
            409,
            f"Expected {expected.value}, "
            f"current status is {incident.status.value}"
        )


def get_assigned_ambulance(db, workflow, incident):

    ambulance = db.query(Ambulance).filter(
        Ambulance.id == workflow.ambulance_id
    ).with_for_update().first()

    if not ambulance:
        raise HTTPException(404, "Ambulance not found")

    if (
        ambulance.current_incident_id != incident.id
        or not ambulance.is_simulated
    ):
        raise HTTPException(
            409,
            "Ambulance is not assigned to this incident"
        )

    return ambulance


def update_status(db, incident, user, new_status, title):

    previous_status = incident.status.value

    incident.status = new_status

    log_event(
        db=db,
        incident_id=incident.id,
        performed_by=user.id,
        event_type=new_status.value,
        title=title,
        previous_status=previous_status,
        new_status=new_status.value
    )


def success_response(incident):

    return {
        "incident_id": incident.id,
        "status": incident.status.value,
        "message": "Workflow updated successfully",
        "is_simulated": True
    }


# ==============================
# 1. ASSIGN AMBULANCE
# ==============================

@router.post("/{incident_id}/assign-ambulance")
def assign_ambulance(
    incident_id: UUID,
    data: AmbulanceAssignment,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.SOS_TRIGGERED
    )

    existing_workflow = db.query(EmergencyWorkflow).filter(
        EmergencyWorkflow.incident_id == incident.id
    ).first()

    if existing_workflow:
        raise HTTPException(
            409,
            "Use the dispatch reassignment endpoint"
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
        raise HTTPException(409, "Ambulance unavailable")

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

    workflow = EmergencyWorkflow(
        incident_id=incident.id,
        ambulance_id=ambulance.id
    )

    db.add(workflow)

    ambulance.status = AmbulanceStatus.ASSIGNED
    ambulance.current_incident_id = incident.id

    update_status(
        db,
        incident,
        user,
        IncidentStatus.AMBULANCE_ASSIGNED,
        "Ambulance Assigned"
    )

    db.commit()

    return success_response(incident)


# Ambulance acceptance and en-route transition
# are handled by dispatch.py


# ==============================
# 2. AMBULANCE ARRIVED
# ==============================

@router.patch("/{incident_id}/arrived")
def ambulance_arrived(
    incident_id: UUID,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.AMBULANCE_EN_ROUTE
    )

    workflow = get_workflow(db, incident_id)

    ambulance = get_assigned_ambulance(
        db, workflow, incident
    )

    ambulance.status = AmbulanceStatus.AT_SCENE

    update_status(
        db,
        incident,
        user,
        IncidentStatus.AMBULANCE_ARRIVED,
        "Ambulance Arrived at Scene"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 3. PATIENT ASSESSMENT
# ==============================

@router.post("/{incident_id}/assessment")
def assess_patient(
    incident_id: UUID,
    data: PatientAssessment,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.AMBULANCE_ARRIVED
    )

    workflow = get_workflow(db, incident_id)

    workflow.patient_assessment = data.model_dump()

    incident.severity = data.severity

    update_status(
        db,
        incident,
        user,
        IncidentStatus.PATIENT_ASSESSED,
        "Patient Assessment Completed"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 4. SELECT HOSPITAL
# ==============================

@router.post("/{incident_id}/select-hospital")
def select_hospital(
    incident_id: UUID,
    data: HospitalSelection,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.PATIENT_ASSESSED
    )

    workflow = get_workflow(db, incident_id)

    hospital = db.query(Hospital).filter(
        Hospital.id == data.hospital_id
    ).with_for_update().first()

    if not hospital:
        raise HTTPException(404, "Hospital not found")

    if (
        not hospital.is_active
        or not hospital.emergency_available
        or hospital.available_beds <= 0
        or not hospital.is_simulated
    ):
        raise HTTPException(409, "Hospital unavailable")

    workflow.hospital_id = hospital.id

    update_status(
        db,
        incident,
        user,
        IncidentStatus.HOSPITAL_SELECTED,
        "Hospital Selected"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 5. HOSPITAL ACCEPTANCE
# ==============================

@router.patch("/{incident_id}/accept")
def hospital_accept(
    incident_id: UUID,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.HOSPITAL_SELECTED
    )

    workflow = get_workflow(db, incident_id)

    hospital = db.query(Hospital).filter(
        Hospital.id == workflow.hospital_id
    ).with_for_update().first()

    if (
        not hospital
        or not hospital.is_active
        or not hospital.emergency_available
        or hospital.available_beds <= 0
        or not hospital.is_simulated
    ):
        raise HTTPException(409, "Hospital unavailable")

    hospital.available_beds -= 1

    workflow.hospital_accepted = True

    workflow.hospital_accepted_at = datetime.now(
        timezone.utc
    )

    update_status(
        db,
        incident,
        user,
        IncidentStatus.HOSPITAL_ACCEPTED,
        "Hospital Accepted Patient"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 6. START TRANSPORTATION
# ==============================

@router.patch("/{incident_id}/transport")
def start_transport(
    incident_id: UUID,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.HOSPITAL_ACCEPTED
    )

    workflow = get_workflow(db, incident_id)

    ambulance = get_assigned_ambulance(
        db, workflow, incident
    )

    ambulance.status = AmbulanceStatus.TRANSPORTING

    update_status(
        db,
        incident,
        user,
        IncidentStatus.TRANSPORTING,
        "Patient Transportation Started"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 7. DIGITAL HANDOVER
# ==============================

@router.post("/{incident_id}/handover")
def digital_handover(
    incident_id: UUID,
    data: HandoverData,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.TRANSPORTING
    )

    workflow = get_workflow(db, incident_id)

    workflow.handover_notes = data.notes

    workflow.handover_at = datetime.now(
        timezone.utc
    )

    update_status(
        db,
        incident,
        user,
        IncidentStatus.HANDOVER_COMPLETED,
        "Digital Patient Handover Completed"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 8. COMPLETE EMERGENCY
# ==============================

@router.patch("/{incident_id}/complete")
def complete_emergency(
    incident_id: UUID,
    user: User = Depends(manager_access),
    db: Session = Depends(get_db)
):

    incident = get_incident(db, incident_id)

    require_status(
        incident,
        IncidentStatus.HANDOVER_COMPLETED
    )

    workflow = get_workflow(db, incident_id)

    ambulance = get_assigned_ambulance(
        db, workflow, incident
    )

    ambulance.status = AmbulanceStatus.AVAILABLE

    ambulance.current_incident_id = None

    now = datetime.now(timezone.utc)

    incident.completed_at = now
    workflow.completed_at = now

    update_status(
        db,
        incident,
        user,
        IncidentStatus.COMPLETED,
        "Emergency Response Completed"
    )

    db.commit()

    return success_response(incident)


# ==============================
# 9. GET WORKFLOW DETAILS
# ==============================

@router.get("/{incident_id}")
def workflow_details(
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

    workflow = get_workflow(db, incident_id)

    ambulance = db.get(
        Ambulance,
        workflow.ambulance_id
    )

    hospital = (
        db.get(Hospital, workflow.hospital_id)
        if workflow.hospital_id
        else None
    )

    active_assignment = (
        ambulance is not None
        and ambulance.current_incident_id == incident.id
        and incident.status not in [
            IncidentStatus.SOS_TRIGGERED,
            IncidentStatus.COMPLETED,
            IncidentStatus.CANCELLED
        ]
    )

    response = {
        "incident_id": incident.id,
        "status": incident.status.value,
        "severity": incident.severity,

        "ambulance": {
            "id": ambulance.id,
            "name": ambulance.ambulance_name,
            "latitude": ambulance.latitude,
            "longitude": ambulance.longitude,
            "status": ambulance.status.value
        } if active_assignment else None,

        "hospital": {
            "id": hospital.id,
            "name": hospital.name,
            "latitude": hospital.latitude,
            "longitude": hospital.longitude
        } if hospital else None,

        "hospital_accepted": workflow.hospital_accepted,
        "assigned_at": workflow.assigned_at,
        "completed_at": workflow.completed_at,
        "is_simulated": incident.is_simulated
    }

    if is_manager or incident.patient_id == user.id:

        response["assessment"] = workflow.patient_assessment

        response["handover_notes"] = workflow.handover_notes

    return response