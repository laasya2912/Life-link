import uuid

from sqlalchemy import (
    Column,
    String,
    Text,
    DateTime,
    ForeignKey,
    Index
)

from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func

from app.core.database import Base


class IncidentEvent(Base):

    __tablename__ = "incident_events"

    __table_args__ = (
        Index(
            "ix_incident_events_timeline",
            "incident_id",
            "created_at"
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    incident_id = Column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id"),
        nullable=False
    )

    performed_by = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=True
    )

    event_type = Column(
        String(100),
        nullable=False
    )

    title = Column(
        String(200),
        nullable=False
    )

    description = Column(
        Text,
        nullable=True
    )

    previous_status = Column(
        String(50),
        nullable=True
    )

    new_status = Column(
        String(50),
        nullable=True
    )

    event_data = Column(
        JSONB,
        default=dict,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )