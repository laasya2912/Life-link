import {
  EMERGENCY_STATUS as S,
  validateTransition,
  getAllowedTransitions,
  isTerminalStatus,
} from "../logic/emergencyWorkflow.js";
import {
  mockAmbulance,
  mockEmergencyRequests,
  mockHospitals,
} from "../data/mockData.js";

let ambulance = structuredClone(mockAmbulance);
let requests = structuredClone(mockEmergencyRequests);
let hospitals = structuredClone(mockHospitals);

export function getAmbulance() {
  return structuredClone(ambulance);
}

export function getEmergencyRequests() {
  return structuredClone(requests);
}

export function getHospitals() {
  return structuredClone(hospitals);
}

export function getActiveEmergency() {
  const active = requests.find(
    (request) =>
      request.ambulanceId === ambulance.id &&
      !["Pending", "Declined", "Completed"].includes(
        request.status
      )
  );

  return active ? structuredClone(active) : null;
}

export function updateAmbulanceAvailability(status) {
  if (!["Available", "Offline"].includes(status)) {
    throw new Error("Invalid availability status");
  }

  if (getActiveEmergency()) {
    throw new Error("An active emergency is in progress");
  }

  ambulance.status = status;

  return getAmbulance();
}

export function acceptEmergency(requestId) {
  if (ambulance.status !== "Available") {
    throw new Error("Ambulance is not available");
  }

  if (getActiveEmergency()) {
    throw new Error("An emergency is already assigned");
  }

  const request = requests.find(
    (item) => item.id === requestId
  );

  if (!request || request.status !== "Pending") {
    throw new Error("Emergency request is unavailable");
  }

  request.status = "Accepted";
  request.ambulanceId = ambulance.id;
  request.acceptedAt = new Date().toISOString();

  request.timeline.push({
    status: "Accepted",
    timestamp: request.acceptedAt,
  });

  ambulance.status = "Busy";

  return structuredClone(request);
}

export function declineEmergency(requestId) {
  const request = requests.find(
    (item) => item.id === requestId
  );

  if (!request || request.status !== "Pending") {
    throw new Error("Emergency request is unavailable");
  }

  request.status = "Declined";

  request.timeline.push({
    status: "Declined",
    timestamp: new Date().toISOString(),
  });

  return structuredClone(request);
}

export function resetOperationsDemo() {
  ambulance = structuredClone(mockAmbulance);
  requests = structuredClone(mockEmergencyRequests);
  hospitals = structuredClone(mockHospitals);
}

const ambulanceControlledStages = Object.freeze([
  S.EN_ROUTE,
  S.ARRIVED_AT_SCENE,
  S.TRANSPORTING,
  S.ARRIVED_AT_HOSPITAL,
]);

export function getAvailableEmergencyActions(requestId) {
  const request = requests.find(
    (item) => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found");
  }

  if (request.ambulanceId !== ambulance.id) {
    return [];
  }

  return getAllowedTransitions(request.status).filter(
    (status) => ambulanceControlledStages.includes(status)
  );
}

export function updateEmergencyStatus(requestId, nextStatus) {
  const request = requests.find(
    (item) => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found");
  }

  if (request.ambulanceId !== ambulance.id) {
    throw new Error("Emergency is not assigned to this ambulance");
  }

  if (isTerminalStatus(request.status)) {
    throw new Error("Emergency is already closed");
  }

  if (ambulance.status !== "Busy") {
    throw new Error("Ambulance has no active assignment");
  }

  validateTransition(request.status, nextStatus);

  if (!ambulanceControlledStages.includes(nextStatus)) {
    throw new Error(
      "This stage requires authorized personnel confirmation"
    );
  }

  const timestamp = new Date().toISOString();

  request.status = nextStatus;
  request.updatedAt = timestamp;

  request.timeline.push({
    status: nextStatus,
    timestamp,
    ambulanceId: ambulance.id,
    source: "ambulance_demo",
    isSimulation: true,
  });

  return structuredClone(request);
}

export function getEmergencyTimeline(requestId) {
  const request = requests.find(
    (item) => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found");
  }

  return structuredClone(request.timeline);
}
