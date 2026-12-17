from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.medical_profile import MedicalProfile

from app.schemas.medical_profile import (
    MedicalProfileCreate,
    MedicalProfileResponse
)


router = APIRouter(
    prefix="/api/medical-profile",
    tags=["Medical Profile"]
)


# Create Medical Profile
@router.post(
    "/",
    response_model=MedicalProfileResponse,
    status_code=201
)
def create_profile(
    data: MedicalProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    existing_profile = db.query(MedicalProfile).filter(
        MedicalProfile.user_id == current_user.id
    ).first()

    if existing_profile:
        raise HTTPException(
            status_code=409,
            detail="Medical profile already exists"
        )

    profile = MedicalProfile(
        user_id=current_user.id,
        **data.model_dump()
    )

    db.add(profile)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create medical profile"
        )

    db.refresh(profile)

    return profile


# Get Own Medical Profile
@router.get(
    "/me",
    response_model=MedicalProfileResponse
)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(MedicalProfile).filter(
        MedicalProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Medical profile not found"
        )

    return profile


# Update Own Medical Profile
@router.put(
    "/me",
    response_model=MedicalProfileResponse
)
def update_profile(
    data: MedicalProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(MedicalProfile).filter(
        MedicalProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Medical profile not found"
        )

    for field, value in data.model_dump().items():
        setattr(profile, field, value)

    db.commit()
    db.refresh(profile)

    return profile