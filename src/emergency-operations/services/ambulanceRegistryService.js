
let ambulance = null;

export function registerAmbulance(details) {
  const vehicleNumber =
    details.vehicleNumber?.trim().toUpperCase();

  const driverName = details.driverName?.trim();
  const paramedicName = details.paramedicName?.trim();

  if (!vehicleNumber || !driverName || !paramedicName) {
    throw new Error("Complete all required details.");
  }

  const allowedTypes = [
    "Basic Life Support",
    "Advanced Life Support",
    "Patient Transport",
  ];

  if (!allowedTypes.includes(details.type)) {
    throw new Error("Invalid ambulance type.");
  }

  if (ambulance) {
    throw new Error("An ambulance is already registered in this session.");
  }

  ambulance = {
    id: crypto.randomUUID(),
    vehicleNumber,
    driverName,
    paramedicName,
    type: details.type,
    status: "Offline",
    verified: false,
    verificationStatus: "Pending",
    activeIncidentId: null,
    location: null,
    registeredAt: new Date().toISOString(),
    isSimulation: true,
  };

  return structuredClone(ambulance);
}

export function getRegisteredAmbulance() {
  return ambulance
    ? structuredClone(ambulance)
    : null;
}

export function updateRegisteredLocation(location) {
  if (!ambulance) {
    throw new Error("Register an ambulance first.");
  }

  if (
    !Number.isFinite(location?.latitude) ||
    !Number.isFinite(location?.longitude) ||
    Math.abs(location.latitude) > 90 ||
    Math.abs(location.longitude) > 180 ||
    !Number.isFinite(Date.parse(location.capturedAt))
  ) {
    throw new Error("Invalid GPS location.");
  }

  ambulance.location = structuredClone(location);

  return getRegisteredAmbulance();
}

export function setRegisteredAvailability(status) {
  if (!ambulance) {
    throw new Error("Ambulance not registered.");
  }

  if (!["Available", "Offline"].includes(status)) {
    throw new Error("Invalid availability status.");
  }

  if (ambulance.activeIncidentId) {
    throw new Error("An emergency is already assigned.");
  }

  if (status === "Available") {
    if (!ambulance.location) {
      throw new Error("GPS location required.");
    }

    const age =
      Date.now() -
      Date.parse(ambulance.location.capturedAt);

    if (!Number.isFinite(age) || age < 0 || age > 60000) {
      throw new Error("GPS location is outdated.");
    }
  }

  ambulance.status = status;

  return getRegisteredAmbulance();
}
