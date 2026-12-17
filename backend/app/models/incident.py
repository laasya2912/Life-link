import uuid
import enum

from sqlalchemy import (
    Column,
    String,
    Text,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    Enum,
    CheckConstraint
)

from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.core.database import Base


class EmergencyType(str, enum.Enum):
    ROAD_ACCIDENT = "road_accident"
    MEDICAL_EMERGENCY = "medical_emergency"
    FALL = "fall"
    FIRE = "fire"
    OTHER = "other"


class IncidentStatus(str, enum.Enum):
    SOS_TRIGGERED = "sos_triggered"
    AMBULANCE_ASSIGNED = "ambulance_assigned"
    AMBULANCE_EN_ROUTE = "ambulance_en_route"
    AMBULANCE_ARRIVED = "ambulance_arrived"
    PATIENT_ASSESSED = "patient_assessed"
    HOSPITAL_SELECTED = "hospital_selected"
    HOSPITAL_ACCEPTED = "hospital_accepted"
    TRANSPORTING = "transporting"
    HANDOVER_COMPLETED = "handover_completed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Incident(Base):
    __tablename__ = "incidents"

    __table_args__ = (
        CheckConstraint(
            "latitude BETWEEN -90 AND 90",
            name="valid_latitude"
        ),
        CheckConstraint(
            "longitude BETWEEN -180 AND 180",
            name="valid_longitude"
        ),
        CheckConstraint(
            "location_accuracy >= 0",
            name="valid_location_accuracy"
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    reported_by = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    patient_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=True
    )

    emergency_type = Column(
        Enum(EmergencyType),
        nullable=False
    )

    status = Column(
        Enum(IncidentStatus),
        default=IncidentStatus.SOS_TRIGGERED,
        nullable=False,
        index=True
    )

    latitude = Column(Float, nullable=False)

    longitude = Column(Float, nullable=False)

    location_accuracy = Column(
        Float,
        nullable=True
    )

    location_address = Column(
        String(500),
        nullable=True
    )

    description = Column(
        Text,
        nullable=True
    )

    severity = Column(
        String(20),
        default="unknown",
        nullable=False
    )

    auto_detected = Column(
        Boolean,
        default=False,
        nullable=False
    )

    is_simulated = Column(
        Boolean,
        default=True,
        nullable=False
    )

    cancellation_reason = Column(
        Text,
        nullable=True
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

    completed_at = Column(
        DateTime(timezone=True),
        nullable=True
    )