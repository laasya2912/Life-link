import uuid

from sqlalchemy import (
    Column, String, Text, DateTime,
    ForeignKey, Boolean
)

from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func

from app.core.database import Base


class EmergencyWorkflow(Base):

    __tablename__ = "emergency_workflows"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    incident_id = Column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id"),
        unique=True,
        nullable=False
    )

    ambulance_id = Column(
        UUID(as_uuid=True),
        ForeignKey("ambulances.id"),
        nullable=False
    )

    hospital_id = Column(
        UUID(as_uuid=True),
        ForeignKey("hospitals.id"),
        nullable=True
    )

    patient_assessment = Column(
        JSONB,
        default=dict,
        nullable=False
    )

    hospital_accepted = Column(
        Boolean,
        default=False,
        nullable=False
    )

    handover_notes = Column(Text, nullable=True)

    assigned_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    hospital_accepted_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    handover_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    completed_at = Column(
        DateTime(timezone=True),
        nullable=True
    )