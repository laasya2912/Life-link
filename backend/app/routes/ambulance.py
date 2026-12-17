from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles

from app.models.user import User, UserRole
from app.models.ambulance import Ambulance, AmbulanceStatus
from app.models.incident import Incident

from app.schemas.ambulance import (
    AmbulanceCreate,
    AmbulanceResponse,
    AmbulanceStatusUpdate,
    AmbulanceLocationUpdate
)


router = APIRouter(
    prefix="/api/ambulances",
    tags=["Ambulance Management"]
)


MANAGEMENT_ROLES = [
    UserRole.ADMIN,
    UserRole.EMERGENCY_COORDINATOR
]


def validate_staff(db, user_id, expected_role):

    if user_id is None:
        return

    user = db.query(User).filter(
        User.id == user_id,
        User.role == expected_role,
        User.is_active == True,
        User.is_verified == True
    ).first()

    if not user:
        raise HTTPException(
            status_code=400,
            detail="Invalid or unapproved staff member"
        )


def get_ambulance_or_404(db, ambulance_id):

    ambulance = db.query(Ambulance).filter(
        Ambulance.id == ambulance_id
    ).first()

    if not ambulance:
        raise HTTPException(
            status_code=404,
            detail="Ambulance not found"
        )

    return ambulance


# Register Ambulance

@router.post(
    "/",
    response_model=AmbulanceResponse,
    status_code=201
)
def register_ambulance(
    data: AmbulanceCreate,
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    ),
    db: Session = Depends(get_db)
):

    vehicle_number = data.vehicle_number.strip().upper()

    existing = db.query(Ambulance).filter(
        Ambulance.vehicle_number == vehicle_number
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Vehicle already registered"
        )

    validate_staff(
        db,
        data.driver_id,
        UserRole.AMBULANCE_DRIVER
    )

    validate_staff(
        db,
        data.paramedic_id,
        UserRole.PARAMEDIC
    )

    if (data.latitude is None) != (data.longitude is None):
        raise HTTPException(
            status_code=400,
            detail="Both latitude and longitude are required"
        )

    ambulance_data = data.model_dump()

    ambulance_data["vehicle_number"] = vehicle_number

    ambulance = Ambulance(
        **ambulance_data,
        status=AmbulanceStatus.OFFLINE,
        is_active=True,
        is_simulated=True,
        last_location_update=(
            datetime.now(timezone.utc)
            if data.latitude is not None
            else None
        )
    )

    db.add(ambulance)

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Vehicle or staff already assigned"
        )

    db.refresh(ambulance)

    return ambulance


# Get All Ambulances

@router.get(
    "/",
    response_model=list[AmbulanceResponse]
)
def get_all_ambulances(
    current_user: User = Depends(
        require_roles(*MANAGEMENT_ROLES)
    ),
    db: Session = Depends(get_db)
):

    return db.query(Ambulance).order_by(
        Ambulance.created_at.desc()
    ).all()


# Get Available Ambulances

@router.get(
    "/available",
    response_model=list[AmbulanceResponse]
)
def get_available_ambulances(
    current_user: User = Depends(
        require_roles(*MANAGEMENT_ROLES)
    ),
    db: Session = Depends(get_db)
):

    return db.query(Ambulance).filter(
        Ambulance.status == AmbulanceStatus.AVAILABLE,
        Ambulance.is_active == True,
        Ambulance.current_incident_id.is_(None),
        Ambulance.latitude.isnot(None),
        Ambulance.longitude.isnot(None)
    ).all()


# Get Ambulance Details

@router.get(
    "/{ambulance_id}",
    response_model=AmbulanceResponse
)
def get_ambulance(
    ambulance_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    ambulance = get_ambulance_or_404(
        db,
        ambulance_id
    )

    allowed = (
        current_user.role in MANAGEMENT_ROLES
        or ambulance.driver_id == current_user.id
        or ambulance.paramedic_id == current_user.id
    )

    if not allowed:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    return ambulance


# Update Ambulance Status

@router.patch(
    "/{ambulance_id}/status",
    response_model=AmbulanceResponse
)
def update_ambulance_status(
    ambulance_id: UUID,
    data: AmbulanceStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    ambulance = db.query(Ambulance).filter(
        Ambulance.id == ambulance_id
    ).with_for_update().first()

    if not ambulance:
        raise HTTPException(
            status_code=404,
            detail="Ambulance not found"
        )

    is_manager = current_user.role in MANAGEMENT_ROLES

    is_driver = (
        current_user.role == UserRole.AMBULANCE_DRIVER
        and ambulance.driver_id == current_user.id
    )

    if not is_manager and not is_driver:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    if ambulance.current_incident_id is not None:
        raise HTTPException(
            status_code=409,
            detail="Ambulance has an active incident"
        )

    allowed_statuses = [
        AmbulanceStatus.AVAILABLE,
        AmbulanceStatus.OFFLINE
    ]

    if is_manager:
        allowed_statuses.append(
            AmbulanceStatus.MAINTENANCE
        )

    if data.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Status must be updated through dispatch workflow"
        )

    if data.status == AmbulanceStatus.AVAILABLE:

        if not ambulance.is_active:
            raise HTTPException(
                status_code=400,
                detail="Ambulance is inactive"
            )

        if ambulance.latitude is None or ambulance.longitude is None:
            raise HTTPException(
                status_code=400,
                detail="Ambulance location is required"
            )

        if ambulance.status == AmbulanceStatus.MAINTENANCE and not is_manager:
            raise HTTPException(
                status_code=403,
                detail="Manager approval required"
            )

    ambulance.status = data.status

    db.commit()
    db.refresh(ambulance)

    return ambulance


# Update Ambulance GPS Location

@router.patch(
    "/{ambulance_id}/location",
    response_model=AmbulanceResponse
)
def update_ambulance_location(
    ambulance_id: UUID,
    data: AmbulanceLocationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    ambulance = get_ambulance_or_404(
        db,
        ambulance_id
    )

    is_manager = current_user.role in MANAGEMENT_ROLES

    is_driver = (
        current_user.role == UserRole.AMBULANCE_DRIVER
        and ambulance.driver_id == current_user.id
    )

    if not is_manager and not is_driver:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    if not ambulance.is_active:
        raise HTTPException(
            status_code=400,
            detail="Ambulance is inactive"
        )

    ambulance.latitude = data.latitude

    ambulance.longitude = data.longitude

    ambulance.last_location_update = datetime.now(
        timezone.utc
    )

    db.commit()
    db.refresh(ambulance)

    return ambulance