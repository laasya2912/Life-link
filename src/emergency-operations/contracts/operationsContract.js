
import {
  EMERGENCY_STATUS
} from "../logic/emergencyWorkflow.js";

export const USER_ROLES = Object.freeze({
  CITIZEN: "citizen",
  AMBULANCE_DRIVER: "ambulance_driver",
  PARAMEDIC: "paramedic",
  HOSPITAL_STAFF: "hospital_staff",
  DISPATCHER: "dispatcher",
  ADMIN: "admin",
});

export const AMBULANCE_STATUS = Object.freeze({
  AVAILABLE: "Available",
  BUSY: "Busy",
  OFFLINE: "Offline",
  OUT_OF_SERVICE: "Out of Service",
});

export const SEVERITY_LEVELS = Object.freeze([
  "Unknown",
  "Low",
  "Moderate",
  "High",
  "Critical",
]);

function isNonEmptyString(value) {
  return typeof value === "string" &&
    value.trim().length > 0;
}

export function validateLocation(location) {
  if (!location || typeof location !== "object") {
    throw new Error("Location is required");
  }

  const { latitude, longitude } = location;

  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw new Error("Invalid latitude");
  }

  if (
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Invalid longitude");
  }

  if (
    location.accuracy != null &&
    (!Number.isFinite(location.accuracy) ||
      location.accuracy < 0)
  ) {
    throw new Error("Invalid GPS accuracy");
  }

  return true;
}

export function validateEmergencyRequest(request) {
  if (!request || typeof request !== "object") {
    throw new Error("Emergency request is required");
  }

  if (!isNonEmptyString(request.id)) {
    throw new Error("Request ID is required");
  }

  if (!isNonEmptyString(request.incidentId)) {
    throw new Error("Incident ID is required");
  }

  if (!isNonEmptyString(request.emergencyType)) {
    throw new Error("Emergency type is required");
  }

  if (!SEVERITY_LEVELS.includes(request.severity)) {
    throw new Error("Invalid severity level");
  }

  if (
    !Object.values(EMERGENCY_STATUS).includes(
      request.status
    )
  ) {
    throw new Error("Invalid emergency status");
  }

  validateLocation(request.location);

  if (
    !isNonEmptyString(request.createdAt) ||
    !Number.isFinite(Date.parse(request.createdAt))
  ) {
    throw new Error("Invalid incident timestamp");
  }

  if (typeof request.isSimulation !== "boolean") {
    throw new Error("Simulation flag is required");
  }

  return true;
}

export function validateAmbulance(ambulance) {
  if (!ambulance || typeof ambulance !== "object") {
    throw new Error("Ambulance data is required");
  }

  if (!isNonEmptyString(ambulance.id)) {
    throw new Error("Ambulance ID is required");
  }

  if (!isNonEmptyString(ambulance.vehicleNumber)) {
    throw new Error("Vehicle number is required");
  }

  if (
    !Object.values(AMBULANCE_STATUS).includes(
      ambulance.status
    )
  ) {
    throw new Error("Invalid ambulance status");
  }

  if (ambulance.location != null) {
    validateLocation(ambulance.location);
  }

  return true;
}

export function validateHospital(hospital) {
  if (!hospital || typeof hospital !== "object") {
    throw new Error("Hospital data is required");
  }

  if (
    !isNonEmptyString(hospital.id) &&
    !(Number.isInteger(hospital.id) && hospital.id > 0)
  ) {
    throw new Error("Hospital ID is required");
  }

  if (!isNonEmptyString(hospital.name)) {
    throw new Error("Hospital name is required");
  }

  validateLocation({
    latitude: hospital.latitude,
    longitude: hospital.longitude,
  });

  if (typeof hospital.availability !== "boolean") {
    throw new Error("Hospital availability is required");
  }

  for (const field of [
    "availableBeds",
    "availableICUBeds"
  ]) {
    if (
      hospital[field] != null &&
      (!Number.isInteger(hospital[field]) ||
        hospital[field] < 0)
    ) {
      throw new Error(`Invalid ${field}`);
    }
  }

  if (
    !Array.isArray(hospital.specialties) ||
    !hospital.specialties.every(isNonEmptyString)
  ) {
    throw new Error("Invalid hospital specialties");
  }

  return true;
}
