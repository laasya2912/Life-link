from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.core.security import hash_password
from app.core.dependencies import require_roles

from app.models.user import User, UserRole

from app.schemas.staff import StaffRegister, StaffApproval
from app.schemas.auth import UserResponse


router = APIRouter(
    prefix="/api/staff",
    tags=["Staff Management"]
)


STAFF_ROLES = [
    UserRole.AMBULANCE_DRIVER,
    UserRole.PARAMEDIC,
    UserRole.HOSPITAL_STAFF,
    UserRole.EMERGENCY_COORDINATOR
]


# Staff Registration
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=201
)
def register_staff(
    data: StaffRegister,
    db: Session = Depends(get_db)
):

    existing = db.query(User).filter(
        or_(
            User.email == data.email.lower(),
            User.phone == data.phone
        )
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Email or phone already registered"
        )

    staff = User(
        full_name=data.full_name,
        email=data.email.lower(),
        phone=data.phone,
        hashed_password=hash_password(data.password),
        role=UserRole(data.role),
        is_active=True,
        is_verified=False
    )

    db.add(staff)

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email or phone already registered"
        )

    db.refresh(staff)

    return staff


# Pending Staff Accounts
@router.get(
    "/pending",
    response_model=list[UserResponse]
)
def pending_staff(
    admin: User = Depends(
        require_roles(UserRole.ADMIN)
    ),
    db: Session = Depends(get_db)
):

    return db.query(User).filter(
        User.role.in_(STAFF_ROLES),
        User.is_verified.is_(False),
        User.is_active.is_(True)
    ).all()


# All Staff Accounts
@router.get(
    "/",
    response_model=list[UserResponse]
)
def all_staff(
    admin: User = Depends(
        require_roles(UserRole.ADMIN)
    ),
    db: Session = Depends(get_db)
):

    return db.query(User).filter(
        User.role.in_(STAFF_ROLES)
    ).all()


# Approve or Reject Staff
@router.patch(
    "/{staff_id}/approval",
    response_model=UserResponse
)
def approve_staff(
    staff_id: UUID,
    data: StaffApproval,
    admin: User = Depends(
        require_roles(UserRole.ADMIN)
    ),
    db: Session = Depends(get_db)
):

    staff = db.query(User).filter(
        User.id == staff_id,
        User.role.in_(STAFF_ROLES)
    ).with_for_update().first()

    if not staff:
        raise HTTPException(
            status_code=404,
            detail="Staff account not found"
        )

    staff.is_verified = data.approved
    staff.is_active = data.approved

    db.commit()
    db.refresh(staff)

    return staff