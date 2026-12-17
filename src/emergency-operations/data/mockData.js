
import incidents from "../../data/incidents.json" with { type: "json" };
import hospitals from "../../data/hospitals.json" with { type: "json" };

export const mockAmbulance = {
  id: "AMB-001",
  vehicleNumber: "DEMO-AMB-001",
  driverName: "Demo Driver",
  paramedicName: "Demo Paramedic",
  type: "Advanced Life Support",
  status: "Available",
  location: {
    latitude: 16.512,
    longitude: 80.652,
  },
  completedTrips: 0,
};

export const mockEmergencyRequests = incidents.map(
  (incident) => ({
    id: `REQ-${incident.id}`,
    incidentId: incident.id,
    patientName: "Unknown Patient",
    emergencyType: "Road Accident",
    severity: "Critical",
    severitySource: "Simulated demo classification",
    status: "Pending",
    ambulanceId: null,
    location: incident.location,
    locationLabel: "Vijayawada - Simulated GPS",
    distance: 2.4,
    estimatedArrival: 8,
    createdAt: new Date().toISOString(),
    description: "Simulated accident alert. Patient condition not yet verified.",
    isSimulation: true,
    timeline: [],
  })
);

export const mockHospitals = hospitals.map(
  (hospital, index) => ({
    ...hospital,
    availableBeds: hospital.availability ? 5 + index : 0,
    availableICUBeds: hospital.availability ? 2 : 0,
    emergencyDepartment: hospital.availability,
    traumaSupport: hospital.specialties.includes("Trauma"),
    resourceUpdatedAt: new Date().toISOString(),
    isSimulation: true,
  })
);

export const responseStages = [
  "Accepted",
  "En Route",
  "Arrived at Scene",
  "Patient Assessed",
  "Hospital Confirmed",
  "Transporting",
  "Handed Over",
  "Completed",
];
