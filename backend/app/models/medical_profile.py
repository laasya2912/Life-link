import uuid

from sqlalchemy import (
    Column,
    String,
    Text,
    Date,
    DateTime,
    Boolean,
    ForeignKey
)

from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func

from app.core.database import Base


class MedicalProfile(Base):
    __tablename__ = "medical_profiles"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    date_of_birth = Column(Date, nullable=True)

    blood_group = Column(String(10), nullable=True)

    allergies = Column(JSONB, default=list, nullable=False)

    medical_conditions = Column(
        JSONB, default=list, nullable=False
    )

    current_medications = Column(
        JSONB, default=list, nullable=False
    )

    previous_surgeries = Column(
        JSONB, default=list, nullable=False
    )

    emergency_contacts = Column(
        JSONB, default=list, nullable=False
    )

    preferred_hospital = Column(
        String(200), nullable=True
    )

    medical_notes = Column(Text, nullable=True)

    emergency_sharing_enabled = Column(
        Boolean,
        default=False,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )