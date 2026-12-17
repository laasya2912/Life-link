from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles

from app.models.user import User, UserRole
from app.models.incident import Incident, IncidentStatus
from app.models.ambulance import Ambulance, AmbulanceStatus
from app.models.hospital import Hospital

from app.schemas.incident import IncidentResponse


router = APIRouter(
    prefix="/api/coordinator",
    tags=["Emergency Coordinator"]
)


coordinator_access = require_roles(
    UserRole.ADMIN,
    UserRole.EMERGENCY_COORDINATOR
)


# Dashboard Statistics
@router.get("/dashboard")
def dashboard(
    user: User = Depends(coordinator_access),
    db: Session = Depends(get_db)
):

    total_incidents = db.query(Incident).count()

    active_incidents = db.query(Incident).filter(
        Incident.status.notin_([
            IncidentStatus.COMPLETED,
            IncidentStatus.CANCELLED
        ])
    ).count()

    completed_incidents = db.query(Incident).filter(
        Incident.status == IncidentStatus.COMPLETED
    ).count()

    cancelled_incidents = db.query(Incident).filter(
        Incident.status == IncidentStatus.CANCELLED
    ).count()

    available_ambulances = db.query(Ambulance).filter(
        Ambulance.status == AmbulanceStatus.AVAILABLE,
        Ambulance.is_active.is_(True)
    ).count()

    available_hospitals = db.query(Hospital).filter(
        Hospital.is_active.is_(True),
        Hospital.emergency_available.is_(True),
        Hospital.available_beds > 0
    ).count()

    return {
        "total_incidents": total_incidents,
        "active_incidents": active_incidents,
        "completed_incidents": completed_incidents,
        "cancelled_incidents": cancelled_incidents,
        "available_ambulances": available_ambulances,
        "available_hospitals": available_hospitals
    }


# All Emergency Incidents
@router.get(
    "/incidents",
    response_model=list[IncidentResponse]
)
def all_incidents(
    user: User = Depends(coordinator_access),
    db: Session = Depends(get_db)
):

    return db.query(Incident).order_by(
        Incident.created_at.desc()
    ).all()


# Active Emergency Incidents
@router.get(
    "/incidents/active",
    response_model=list[IncidentResponse]
)
def active_incidents(
    user: User = Depends(coordinator_access),
    db: Session = Depends(get_db)
):

    return db.query(Incident).filter(
        Incident.status.notin_([
            IncidentStatus.COMPLETED,
            IncidentStatus.CANCELLED
        ])
    ).order_by(
        Incident.created_at.desc()
    ).all()


# Unassigned Emergency Incidents
@router.get(
    "/incidents/unassigned",
    response_model=list[IncidentResponse]
)
def unassigned_incidents(
    user: User = Depends(coordinator_access),
    db: Session = Depends(get_db)
):

    return db.query(Incident).filter(
        Incident.status == IncidentStatus.SOS_TRIGGERED
    ).order_by(
        Incident.created_at.asc()
    ).all()