import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import Base, engine

from app.models.user import User
from app.models.medical_profile import MedicalProfile
from app.models.incident import Incident
from app.models.incident_event import IncidentEvent
from app.models.ambulance import Ambulance
from app.models.hospital import Hospital
from app.models.emergency_workflow import EmergencyWorkflow

from app.routes import (
    auth,
    medical_profile,
    incident,
    timeline,
    ambulance,
    hospital,
    workflow,
    tracking,
    notifications
)


Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="LifeLink AI Backend",
    description="Intelligent Emergency Response System",
    version="1.0.0"
)


origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173"
    ).split(",")
    if origin.strip()
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(auth.router)
app.include_router(medical_profile.router)
app.include_router(incident.router)
app.include_router(timeline.router)
app.include_router(ambulance.router)
app.include_router(hospital.router)
app.include_router(workflow.router)
app.include_router(tracking.router)
app.include_router(notifications.router)


@app.get("/")
def root():

    return {
        "message": "Welcome to LifeLink AI Backend",
        "status": "running"
    }


@app.get("/api/health")
def health_check():

    return {
        "status": "healthy",
        "service": "LifeLink AI"
    }