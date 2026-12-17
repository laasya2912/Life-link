import { resetHospitalCoordination } from "./hospitalCoordinationService.js";
import { createHandoverConfirmation } from "./handoverConfirmationService.js";
import {
  getAcceptedHospitalRequest,
} from "./hospitalCoordinationService.js";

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
    request =>
      request.ambulanceId === ambulance.id &&
      !["Pending", "Declined", "Completed", "Cancelled"]
        .includes(request.status)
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
    item => item.id === requestId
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
    item => item.id === requestId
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
  resetHospitalCoordination();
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
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found");
  }

  if (request.ambulanceId !== ambulance.id) {
    return [];
  }

  return getAllowedTransitions(request.status).filter(
    status => ambulanceControlledStages.includes(status)
  );
}

export function updateEmergencyStatus(requestId, nextStatus) {
  const request = requests.find(
    item => item.id === requestId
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
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found");
  }

  return structuredClone(request.timeline);
}

export function submitPatientAssessment(requestId, assessment) {
  const request = requests.find(
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found.");
  }

  if (request.ambulanceId !== ambulance.id) {
    throw new Error(
      "Emergency is not assigned to this ambulance."
    );
  }

  if (ambulance.status !== "Busy") {
    throw new Error("No active ambulance assignment.");
  }

  if (request.status !== S.ARRIVED_AT_SCENE) {
    throw new Error(
      "Assessment requires arrival at the scene."
    );
  }

  if (
    !assessment?.id ||
    assessment.incidentId !== request.incidentId ||
    assessment.isSimulation !== true ||
    assessment.officiallyVerified !== false
  ) {
    throw new Error("Invalid prototype assessment.");
  }

  validateTransition(
    request.status,
    S.PATIENT_ASSESSED
  );

  const timestamp = new Date().toISOString();

  request.assessment = structuredClone(assessment);
  request.status = S.PATIENT_ASSESSED;
  request.updatedAt = timestamp;

  request.timeline.push({
    status: S.PATIENT_ASSESSED,
    timestamp,
    assessmentId: assessment.id,
    source: "paramedic_demo",
    isSimulation: true,
  });

  return structuredClone(request);
}

export function confirmHospitalForEmergency(requestId) {
  const request = requests.find(
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found.");
  }

  if (request.isSimulation !== true) {
    throw new Error("Only simulation supported.");
  }

  if (
    request.ambulanceId !== ambulance.id ||
    ambulance.status !== "Busy"
  ) {
    throw new Error("Invalid ambulance assignment.");
  }

  if (request.status !== S.PATIENT_ASSESSED) {
    throw new Error(
      "Emergency is not awaiting hospital confirmation."
    );
  }

  const coordination = getAcceptedHospitalRequest(
    request.incidentId
  );

  if (!coordination) {
    throw new Error("Hospital acceptance is required.");
  }

  if (
    coordination.emergencyRequestId !== request.id ||
    coordination.ambulanceId !== request.ambulanceId ||
    coordination.isSimulation !== true
  ) {
    throw new Error(
      "Hospital coordination assignment mismatch."
    );
  }

  validateTransition(
    request.status,
    S.HOSPITAL_CONFIRMED
  );

  const timestamp = new Date().toISOString();

  request.confirmedHospital = {
    id: coordination.hospitalId,
    name: coordination.hospitalName,

    location: coordination.hospitalLocation
      ? structuredClone(coordination.hospitalLocation)
      : null,

    coordinationRequestId: coordination.id,
    confirmedAt: coordination.respondedAt,
    confirmedBy: coordination.respondedBy,
    officiallyVerified: false,
    isSimulation: true,
  };

  request.status = S.HOSPITAL_CONFIRMED;
  request.updatedAt = timestamp;

  request.timeline.push({
    status: S.HOSPITAL_CONFIRMED,
    timestamp,
    hospitalId: coordination.hospitalId,
    coordinationRequestId: coordination.id,
    source: "hospital_coordination_demo",
    isSimulation: true,
  });

  return structuredClone(request);
}


export function confirmPatientHandover(requestId, input) {
  const request = requests.find(
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found.");
  }

  if (
    request.ambulanceId !== ambulance.id ||
    ambulance.status !== "Busy"
  ) {
    throw new Error("Invalid ambulance assignment.");
  }

  validateTransition(
    request.status,
    S.HANDED_OVER
  );

  const confirmation =
    createHandoverConfirmation(request, input);

  request.handoverConfirmation = confirmation;
  request.status = S.HANDED_OVER;
  request.updatedAt = confirmation.receivedAt;

  request.timeline.push({
    status: S.HANDED_OVER,
    timestamp: confirmation.receivedAt,
    hospitalId: confirmation.hospitalId,
    handoverId: confirmation.id,
    receivedBy: confirmation.receivedBy,
    source: "hospital_handover_demo",
    isSimulation: true,
  });

  return structuredClone(request);
}


export function completeEmergency(requestId, input) {
  const request = requests.find(
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Emergency request not found.");
  }

  if (request.isSimulation !== true) {
    throw new Error("Only simulation supported.");
  }

  if (request.status === S.COMPLETED) {
    throw new Error("Emergency already completed.");
  }

  if (
    request.ambulanceId !== ambulance.id ||
    ambulance.status !== "Busy"
  ) {
    throw new Error("Invalid ambulance assignment.");
  }

  if (request.status !== S.HANDED_OVER) {
    throw new Error("Patient handover must be completed first.");
  }

  const handover = request.handoverConfirmation;

  if (
    !handover ||
    handover.patientReceived !== true ||
    handover.incidentId !== request.incidentId ||
    handover.emergencyRequestId !== request.id ||
    handover.ambulanceId !== ambulance.id ||
    handover.hospitalId !== request.confirmedHospital?.id ||
    handover.isSimulation !== true
  ) {
    throw new Error("Valid handover confirmation required.");
  }

  const completedBy = input?.completedBy?.trim();

  if (!completedBy) {
    throw new Error("Completing staff name required.");
  }

  if (input.confirmCompletion !== true) {
    throw new Error("Completion must be acknowledged.");
  }

  validateTransition(request.status, S.COMPLETED);

  const timestamp = new Date().toISOString();

  request.completion = {
    id: "COMPLETE-" + crypto.randomUUID(),
    incidentId: request.incidentId,
    emergencyRequestId: request.id,
    ambulanceId: ambulance.id,
    hospitalId: handover.hospitalId,
    handoverId: handover.id,
    completedBy,
    completedAt: timestamp,
    notes: input.notes?.trim() || "",
    isSimulation: true,
    officiallyVerified: false,
  };

  request.status = S.COMPLETED;
  request.completedAt = timestamp;
  request.updatedAt = timestamp;

  request.timeline.push({
    status: S.COMPLETED,
    timestamp,
    ambulanceId: ambulance.id,
    completedBy,
    source: "emergency_completion_demo",
    isSimulation: true,
  });

  ambulance.status = "Available";

  ambulance.completedTrips =
    (ambulance.completedTrips || 0) + 1;

  return structuredClone(request);
}

export function getCompletedEmergencies() {
  return structuredClone(
    requests.filter(
      request => request.status === S.COMPLETED
    )
  );
}
