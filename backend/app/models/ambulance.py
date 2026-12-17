import uuid
import enum

from sqlalchemy import (
    Column,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    Enum,
    CheckConstraint
)

from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func

from app.core.database import Base


class AmbulanceType(str, enum.Enum):

    BASIC = "basic"
    ADVANCED = "advanced"
    CRITICAL_CARE = "critical_care"


class AmbulanceStatus(str, enum.Enum):

    AVAILABLE = "available"
    ASSIGNED = "assigned"
    EN_ROUTE = "en_route"
    AT_SCENE = "at_scene"
    TRANSPORTING = "transporting"
    OFFLINE = "offline"
    MAINTENANCE = "maintenance"


class Ambulance(Base):

    __tablename__ = "ambulances"

    __table_args__ = (
        CheckConstraint(
            "latitude BETWEEN -90 AND 90",
            name="ambulance_valid_latitude"
        ),
        CheckConstraint(
            "longitude BETWEEN -180 AND 180",
            name="ambulance_valid_longitude"
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    vehicle_number = Column(
        String(30),
        unique=True,
        nullable=False
    )

    ambulance_name = Column(
        String(100),
        nullable=False
    )

    ambulance_type = Column(
        Enum(AmbulanceType),
        default=AmbulanceType.BASIC,
        nullable=False
    )

    status = Column(
        Enum(AmbulanceStatus),
        default=AmbulanceStatus.OFFLINE,
        nullable=False,
        index=True
    )

    driver_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        unique=True,
        nullable=True
    )

    paramedic_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        unique=True,
        nullable=True
    )

    latitude = Column(
        Float,
        nullable=True
    )

    longitude = Column(
        Float,
        nullable=True
    )

    equipment = Column(
        JSONB,
        default=list,
        nullable=False
    )

    contact_number = Column(
        String(15),
        nullable=True
    )

    current_incident_id = Column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id"),
        unique=True,
        nullable=True
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    is_simulated = Column(
        Boolean,
        default=True,
        nullable=False
    )

    last_location_update = Column(
        DateTime(timezone=True),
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