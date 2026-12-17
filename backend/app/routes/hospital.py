from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles

from app.models.user import User, UserRole
from app.models.hospital import Hospital


router = APIRouter(
    prefix="/api/hospitals",
    tags=["Hospital Management"]
)


class HospitalAvailabilityUpdate(BaseModel):

    available_beds: int = Field(ge=0)

    icu_beds: int = Field(ge=0)

    emergency_available: bool


@router.get("/")
def get_hospitals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    return db.query(Hospital).filter(
        Hospital.is_active == True
    ).all()


@router.get("/available")
def get_available_hospitals(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    return db.query(Hospital).filter(
        Hospital.is_active == True,
        Hospital.emergency_available == True,
        Hospital.available_beds > 0
    ).all()


@router.get("/{hospital_id}")
def get_hospital(
    hospital_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    hospital = db.query(Hospital).filter(
        Hospital.id == hospital_id,
        Hospital.is_active == True
    ).first()

    if not hospital:
        raise HTTPException(
            status_code=404,
            detail="Hospital not found"
        )

    return hospital


@router.patch("/{hospital_id}/availability")
def update_availability(
    hospital_id: UUID,
    data: HospitalAvailabilityUpdate,
    current_user: User = Depends(
        require_roles(
            UserRole.ADMIN,
            UserRole.EMERGENCY_COORDINATOR
        )
    ),
    db: Session = Depends(get_db)
):

    hospital = db.query(Hospital).filter(
        Hospital.id == hospital_id
    ).with_for_update().first()

    if not hospital:
        raise HTTPException(
            status_code=404,
            detail="Hospital not found"
        )

    hospital.available_beds = data.available_beds
    hospital.icu_beds = data.icu_beds
    hospital.emergency_available = data.emergency_available

    db.commit()
    db.refresh(hospital)

    return hospital