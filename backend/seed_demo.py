from datetime import datetime, timezone

from app.core.database import Base, engine, SessionLocal

from app.models.user import User
from app.models.medical_profile import MedicalProfile
from app.models.incident import Incident
from app.models.incident_event import IncidentEvent

from app.models.ambulance import (
    Ambulance,
    AmbulanceType,
    AmbulanceStatus
)

from app.models.hospital import Hospital


Base.metadata.create_all(bind=engine)

db = SessionLocal()


ambulances = [
    {
        "vehicle_number": "DEMO-AMB-001",
        "ambulance_name": "LifeLink Advanced Ambulance",
        "ambulance_type": AmbulanceType.ADVANCED,
        "latitude": 16.5102,
        "longitude": 80.6500,
        "equipment": [
            "Oxygen Cylinder",
            "Defibrillator",
            "ECG Monitor",
            "Stretcher"
        ]
    },
    {
        "vehicle_number": "DEMO-AMB-002",
        "ambulance_name": "LifeLink Basic Ambulance",
        "ambulance_type": AmbulanceType.BASIC,
        "latitude": 16.5193,
        "longitude": 80.6305,
        "equipment": [
            "Oxygen Cylinder",
            "First Aid Kit",
            "Stretcher"
        ]
    },
    {
        "vehicle_number": "DEMO-AMB-003",
        "ambulance_name": "LifeLink Critical Care Ambulance",
        "ambulance_type": AmbulanceType.CRITICAL_CARE,
        "latitude": 16.4932,
        "longitude": 80.6712,
        "equipment": [
            "Ventilator",
            "Defibrillator",
            "ECG Monitor",
            "Patient Monitor",
            "Oxygen Cylinder"
        ]
    }
]


hospitals = [
    {
        "name": "LifeLink Demo Trauma Centre",
        "address": "Vijayawada - Simulated Location A",
        "latitude": 16.5125,
        "longitude": 80.6540,
        "available_beds": 15,
        "icu_beds": 5,
        "specialties": [
            "Trauma",
            "Orthopedics",
            "Emergency Medicine"
        ],
        "facilities": [
            "CT Scan",
            "ICU",
            "Operation Theatre",
            "Blood Bank"
        ],
        "trauma_center": True
    },
    {
        "name": "LifeLink Demo Multispeciality Hospital",
        "address": "Vijayawada - Simulated Location B",
        "latitude": 16.5250,
        "longitude": 80.6420,
        "available_beds": 25,
        "icu_beds": 8,
        "specialties": [
            "Cardiology",
            "Neurology",
            "General Medicine"
        ],
        "facilities": [
            "MRI",
            "ICU",
            "ECG",
            "Emergency Department"
        ],
        "trauma_center": False
    },
    {
        "name": "LifeLink Demo Critical Care Hospital",
        "address": "Vijayawada - Simulated Location C",
        "latitude": 16.4980,
        "longitude": 80.6750,
        "available_beds": 10,
        "icu_beds": 6,
        "specialties": [
            "Critical Care",
            "Neurosurgery",
            "Trauma"
        ],
        "facilities": [
            "Ventilator",
            "CT Scan",
            "ICU",
            "Blood Bank"
        ],
        "trauma_center": True
    }
]


try:

    for data in ambulances:

        existing = db.query(Ambulance).filter(
            Ambulance.vehicle_number == data["vehicle_number"]
        ).first()

        if not existing:

            ambulance = Ambulance(
                **data,
                status=AmbulanceStatus.AVAILABLE,
                is_active=True,
                is_simulated=True,
                last_location_update=datetime.now(timezone.utc)
            )

            db.add(ambulance)

            print("Created:", data["vehicle_number"])

        else:

            if (
                existing.is_simulated
                and existing.is_active
                and existing.current_incident_id is None
                and existing.status == AmbulanceStatus.OFFLINE
                and existing.latitude is not None
                and existing.longitude is not None
            ):
                existing.status = AmbulanceStatus.AVAILABLE

            print("Already exists:", data["vehicle_number"])


    for data in hospitals:

        existing = db.query(Hospital).filter(
            Hospital.name == data["name"]
        ).first()

        if not existing:

            hospital = Hospital(
                **data,
                emergency_available=True,
                is_active=True,
                is_simulated=True
            )

            db.add(hospital)

            print("Created:", data["name"])

        else:

            print("Already exists:", data["name"])


    db.commit()

    print("\nDemo data inserted successfully!")


except Exception:

    db.rollback()
    raise


finally:

    db.close()