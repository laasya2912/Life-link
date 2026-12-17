import re

from fastapi import APIRouter, Depends, HTTPException, status

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import or_

from app.core.database import get_db

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)

from app.core.dependencies import (
    get_current_user,
    require_roles
)

from app.models.user import User, UserRole

from app.schemas.auth import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    data: UserRegister,
    db: Session = Depends(get_db)
):

    email = data.email.lower()

    existing_user = db.query(User).filter(
        or_(
            User.email == email,
            User.phone == data.phone
        )
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email or mobile number already registered"
        )

    new_user = User(
        full_name=data.full_name,
        email=email,
        phone=data.phone,
        hashed_password=hash_password(data.password),
        role=UserRole.CITIZEN,
        is_active=True,
        is_verified=False
    )

    db.add(new_user)

    try:
        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email or mobile number already registered"
        )

    db.refresh(new_user)

    return new_user


@router.post("/login", response_model=TokenResponse)
def login(
    data: UserLogin,
    db: Session = Depends(get_db)
):

    identifier = data.identifier.strip().lower()

    if re.fullmatch(r"[6-9][0-9]{9}", identifier):
        identifier = "+91" + identifier

    if "@" in identifier:

        user = db.query(User).filter(
            User.email == identifier
        ).first()

    else:

        matches = db.query(User).filter(
            User.phone == identifier
        ).limit(2).all()

        user = matches[0] if len(matches) == 1 else None

    if not user or not verify_password(
        data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid login credentials"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    if (
        user.role != UserRole.CITIZEN
        and not user.is_verified
    ):
        raise HTTPException(
            status_code=403,
            detail="Staff account approval pending"
        )

    token = create_access_token({
        "sub": str(user.id),
        "role": user.role.value
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user)
):

    return current_user


@router.get("/admin/check")
def admin_check(
    current_user: User = Depends(
        require_roles(UserRole.ADMIN)
    )
):

    return {
        "message": "Admin access granted",
        "user": current_user.full_name
    }