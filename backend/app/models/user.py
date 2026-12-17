import enum
import uuid

from sqlalchemy import Column, String, Boolean, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.core.database import Base


class UserRole(str, enum.Enum):
    CITIZEN = "citizen"
    AMBULANCE_DRIVER = "ambulance_driver"
    PARAMEDIC = "paramedic"
    HOSPITAL_STAFF = "hospital_staff"
    EMERGENCY_COORDINATOR = "emergency_coordinator"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    full_name = Column(String(100), nullable=False)

    email = Column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    phone = Column(
    String(15),
    unique=True,
    nullable=True
)

    hashed_password = Column(String(255), nullable=False)

    role = Column(
        Enum(UserRole),
        default=UserRole.CITIZEN,
        nullable=False
    )

    is_active = Column(Boolean, default=True, nullable=False)

    is_verified = Column(Boolean, default=False, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )