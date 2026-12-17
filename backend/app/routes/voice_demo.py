"""Simulation only. Never calls a phone, cancels a real incident or dispatches a vehicle."""
import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone
from time import time
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import Column, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID as SqlUUID
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, get_db
from app.core.dependencies import get_current_user, require_roles
from app.models.incident import Incident, IncidentStatus, EmergencyType
from app.models.user import User, UserRole
from app.services.event_service import log_event

router = APIRouter(prefix="/api/voice-demo", tags=["Voice verification • simulation"])
staff = require_roles(UserRole.ADMIN, UserRole.EMERGENCY_COORDINATOR)
OPEN = IncidentStatus.SOS_TRIGGERED
# Only simulation clocks. These are not clinical thresholds.
WAIT, RING = 180, 30


class VoiceCheck(Base):
    __tablename__ = "voice_demo_checks"
    incident_id = Column(SqlUUID(as_uuid=True), ForeignKey("incidents.id"), primary_key=True)
    state = Column(String(32), nullable=False)
    deadline = Column(Float, nullable=True, index=True)
    captured = Column(Float, nullable=False)


class Scenario(BaseModel):
    scenario: Literal["uncertain", "critical"]


class Reply(BaseModel):
    action: Literal["safe", "help", "skip", "unreachable", "unclear"]


def record(db, check, state, deadline=None, actor=None):
    check.state, check.deadline = state, deadline
    log_event(db, check.incident_id, "voice_demo_" + state,
              "Voice demo • " + state.replace("_", " "), performed_by=actor,
              event_data={"simulation": True, "deadline": deadline})


def view(check, incident):
    return dict(id=incident.id, state=check.state, deadline=check.deadline,
                now=time(), captured=check.captured, latitude=incident.latitude,
                longitude=incident.longitude, status=incident.status.value,
                simulated=True)


def rows(db):
    return db.query(VoiceCheck, Incident).join(
        Incident, Incident.id == VoiceCheck.incident_id
    ).filter(Incident.is_simulated.is_(True), Incident.status == OPEN)


def advance(db, now):
    due = rows(db).filter(VoiceCheck.deadline <= now).order_by(
        VoiceCheck.deadline
    ).limit(100).with_for_update(skip_locked=True).all()
    for check, _ in due:
        if check.state == "countdown":
            record(db, check, "calling", check.deadline + RING)
        if check.state == "calling" and check.deadline <= now:
            record(db, check, "no_answer")
    db.commit()


def tick():
    with SessionLocal() as db:
        advance(db, time())


async def worker():
    while True:
        try:
            await asyncio.to_thread(tick)
        except Exception:
            logging.exception("Voice demo timer failed")
        await asyncio.sleep(2)


@asynccontextmanager
async def lifespan(app):
    task = asyncio.create_task(worker())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task


@router.get("/mine")
def mine(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = rows(db).filter(Incident.reported_by == user.id).first()
    return view(*row) if row else None


@router.get("/queue")
def queue(user: User = Depends(staff), db: Session = Depends(get_db)):
    return [view(c, i) for c, i in rows(db).order_by(VoiceCheck.captured).all()]


@router.post("/start", status_code=201)
def start(data: Scenario, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(User).filter(User.id == user.id).with_for_update().one()
    if db.query(Incident).filter(
        Incident.reported_by == user.id,
        Incident.status.notin_([IncidentStatus.COMPLETED, IncidentStatus.CANCELLED])
    ).first():
        raise HTTPException(409, "An incident is already open. Review it before starting another demo.")
    now = time()
    urgent = data.scenario == "critical"
    incident = Incident(reported_by=user.id, patient_id=user.id, is_simulated=True,
                        auto_detected=True, emergency_type=EmergencyType.ROAD_ACCIDENT,
                        status=OPEN, latitude=16.5062, longitude=80.648,
                        location_address="Sample coordinates • simulation",
                        description="Single-person voice verification demo",
                        severity="critical" if urgent else "unknown")
    db.add(incident)
    db.flush()
    check = VoiceCheck(incident_id=incident.id, captured=now)
    db.add(check)
    record(db, check, "urgent" if urgent else "countdown", None if urgent else now + WAIT, user.id)
    db.commit()
    return view(check, incident)


@router.post("/{incident_id}/respond")
def respond(incident_id: UUID, data: Reply, user: User = Depends(get_current_user),
            db: Session = Depends(get_db)):
    row = rows(db).filter(Incident.id == incident_id, Incident.reported_by == user.id
                          ).with_for_update().first()
    if not row:
        raise HTTPException(404, "Active demo not found.")
    check, incident = row
    now = time()
    if check.state == "countdown" and now >= check.deadline:
        record(db, check, "calling", check.deadline + RING)
    if check.state == "calling" and now >= check.deadline:
        record(db, check, "no_answer")
    if data.action == "help":
        if check.state not in ("urgent", "help_requested"):
            record(db, check, "help_requested", actor=user.id)
    elif data.action == "skip" and check.state == "countdown":
        record(db, check, "calling", now + RING, user.id)
    elif data.action == "safe" and check.state in ("countdown", "calling"):
        record(db, check, "safety_reported", actor=user.id)
    elif data.action in ("unreachable", "unclear") and check.state == "calling":
        record(db, check, data.action, actor=user.id)
    else:
        raise HTTPException(409, "The check changed. Refresh the status.")
    db.commit()
    return view(check, incident)


@router.post("/{incident_id}/confirm-safe")
def confirm_safe(incident_id: UUID, user: User = Depends(staff), db: Session = Depends(get_db)):
    row = rows(db).filter(Incident.id == incident_id).with_for_update().first()
    if not row or row[0].state != "safety_reported" or row[1].reported_by == user.id:
        raise HTTPException(409, "A separate coordinator must review an active safety report.")
    check, incident = row
    record(db, check, "reviewed_safe", actor=user.id)
    incident.status = IncidentStatus.CANCELLED
    incident.cancellation_reason = "Simulator: safety confirmed by coordinator"
    incident.completed_at = datetime.now(timezone.utc)
    db.commit()
    return view(check, incident)


@router.post("/{incident_id}/end-demo")
def finish(incident_id: UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Explicit reset only for own simulation before assignment.
    row = rows(db).filter(Incident.id == incident_id, Incident.reported_by == user.id
                          ).with_for_update().first()
    if not row:
        raise HTTPException(409, "No resettable simulation.")
    check, incident = row
    record(db, check, "demo_ended", actor=user.id)
    incident.status = IncidentStatus.CANCELLED
    incident.cancellation_reason = "Demo reset, not a safety confirmation"
    incident.completed_at = datetime.now(timezone.utc)
    db.commit()
    return {"ended": True}
