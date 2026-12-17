import uuid

from sqlalchemy import (
    Column, String, Float, Integer,
    Boolean, DateTime, CheckConstraint
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func

from app.core.database import Base


class Hospital(Base):

    __tablename__ = "hospitals"

    __table_args__ = (
        CheckConstraint("available_beds >= 0"),
        CheckConstraint("icu_beds >= 0"),
        CheckConstraint("latitude BETWEEN -90 AND 90"),
        CheckConstraint("longitude BETWEEN -180 AND 180"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    name = Column(String(200), unique=True, nullable=False)

    address = Column(String(500), nullable=False)

    latitude = Column(Float, nullable=False)

    longitude = Column(Float, nullable=False)

    available_beds = Column(Integer, default=0, nullable=False)

    icu_beds = Column(Integer, default=0, nullable=False)

    specialties = Column(JSONB, default=list, nullable=False)

    facilities = Column(JSONB, default=list, nullable=False)

    emergency_available = Column(Boolean, default=True)

    trauma_center = Column(Boolean, default=False)

    is_active = Column(Boolean, default=True)

    is_simulated = Column(Boolean, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )