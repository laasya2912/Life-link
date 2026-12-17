
import {
  createHandoverReport,
} from "../logic/handoverReport.js";

import {
  getRegisteredHospital,
} from "./hospitalRegistryService.js";

import {
  isResourceInformationFresh,
} from "../logic/clinicalHospitalMatcher.js";

export const COORDINATION_STATUS = Object.freeze({
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
});

let coordinationRequests = [];

const listeners = new Set();

function notifyListeners() {
  listeners.forEach(listener => listener());
}

export function subscribeToCoordination(listener) {
  if (typeof listener !== "function") {
    throw new Error("Invalid listener.");
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getCoordinationRequests() {
  return structuredClone(coordinationRequests);
}

export function getHospitalRequests(hospitalId) {
  return structuredClone(
    coordinationRequests.filter(
      request => request.hospitalId === hospitalId
    )
  );
}

export function getIncidentCoordinationRequests(
  incidentId
) {
  return structuredClone(
    coordinationRequests.filter(
      request => request.incidentId === incidentId
    )
  );
}

export function createHospitalCoordinationRequest(
  emergency,
  input
) {
  if (
    !emergency?.incidentId ||
    !emergency?.assessment
  ) {
    throw new Error(
      "Patient assessment is required."
    );
  }

  if (emergency.isSimulation !== true) {
    throw new Error(
      "Real patient coordination is not enabled."
    );
  }

  if (emergency.status !== "Patient Assessed") {
    throw new Error(
      "Emergency is not ready for hospital coordination."
    );
  }

  if (!emergency.ambulanceId) {
    throw new Error(
      "Ambulance assignment required."
    );
  }

  const hospital = getRegisteredHospital();

  if (!hospital) {
    throw new Error(
      "Register a demo hospital first."
    );
  }

  if (
    input?.hospitalId !== hospital.id
  ) {
    throw new Error(
      "Selected hospital is not registered in this session."
    );
  }

  if (hospital.isSimulation !== true) {
    throw new Error(
      "Only simulated hospital coordination is supported."
    );
  }

  if (
    hospital.availability !== true ||
    hospital.emergencyDepartment !== true
  ) {
    throw new Error(
      "Hospital is not reporting emergency availability."
    );
  }

  if (
    !isResourceInformationFresh(
      hospital.resourceUpdatedAt
    )
  ) {
    throw new Error(
      "Hospital resource information is outdated."
    );
  }

  const requestedBy = input.requestedBy?.trim();

  if (!requestedBy) {
    throw new Error(
      "Requesting operator name required."
    );
  }

  const duplicate = coordinationRequests.some(
    request =>
      request.incidentId === emergency.incidentId &&
      [
        COORDINATION_STATUS.PENDING,
        COORDINATION_STATUS.ACCEPTED,
      ].includes(request.status)
  );

  if (duplicate) {
    throw new Error(
      "An active hospital coordination request already exists."
    );
  }

  const report = createHandoverReport(emergency);

  const timestamp = new Date().toISOString();

  const request = {
    id: `COORD-${crypto.randomUUID()}`,

    incidentId: emergency.incidentId,

    emergencyRequestId: emergency.id,

    ambulanceId: emergency.ambulanceId,

    hospitalId: hospital.id,

    hospitalName: hospital.name,

hospitalLocation: {
  latitude: hospital.latitude,
  longitude: hospital.longitude,
},

    hospitalVerified: false,

    emergencyType: emergency.emergencyType,

    clinicalPriority:
      emergency.assessment.clinicalPriority,

    handoverReport: report,

    requestedBy,

    coordinationNotes:
      input.notes?.trim() || "",

    status: COORDINATION_STATUS.PENDING,

    requestedAt: timestamp,

    updatedAt: timestamp,

    respondedAt: null,

    respondedBy: null,

    responseNotes: null,

    timeline: [
      {
        status: COORDINATION_STATUS.PENDING,
        timestamp,
        actor: requestedBy,
      },
    ],

    isSimulation: true,

    officiallyVerified: false,
  };

  coordinationRequests.push(request);

  notifyListeners();

  return structuredClone(request);
}

export function resetHospitalCoordination() {
  coordinationRequests = [];
  notifyListeners();
}

export function respondToHospitalRequest(
  requestId,
  input
) {
  const request = coordinationRequests.find(
    item => item.id === requestId
  );

  if (!request) {
    throw new Error("Coordination request not found.");
  }

  if (request.isSimulation !== true) {
    throw new Error("Only simulation requests supported.");
  }

  if (request.status !== COORDINATION_STATUS.PENDING) {
    throw new Error("Request has already been processed.");
  }

  const hospital = getRegisteredHospital();

  if (!hospital || hospital.id !== request.hospitalId) {
    throw new Error("Hospital identity mismatch.");
  }

  const decision = input?.decision;

  if (
    ![
      COORDINATION_STATUS.ACCEPTED,
      COORDINATION_STATUS.REJECTED,
    ].includes(decision)
  ) {
    throw new Error("Invalid hospital decision.");
  }

  const respondedBy = input.respondedBy?.trim();
  const notes = input.notes?.trim() || "";

  if (!respondedBy) {
    throw new Error("Responding staff name required.");
  }

  if (
    decision === COORDINATION_STATUS.REJECTED &&
    !notes
  ) {
    throw new Error("Rejection reason is required.");
  }

  if (decision === COORDINATION_STATUS.ACCEPTED) {
    if (
      hospital.availability !== true ||
      hospital.emergencyDepartment !== true
    ) {
      throw new Error(
        "Hospital is not reporting emergency availability."
      );
    }

    if (
      !isResourceInformationFresh(
        hospital.resourceUpdatedAt
      )
    ) {
      throw new Error(
        "Update hospital resource information first."
      );
    }
  }

  const timestamp = new Date().toISOString();

  request.status = decision;
  request.respondedBy = respondedBy;
  request.respondedAt = timestamp;
  request.responseNotes = notes;
  request.updatedAt = timestamp;

  request.timeline.push({
    status: decision,
    timestamp,
    actor: respondedBy,
    notes,
    isSimulation: true,
  });

  notifyListeners();

  return structuredClone(request);
}

export function getAcceptedHospitalRequest(
  incidentId
) {
  const request = coordinationRequests.find(
    item =>
      item.incidentId === incidentId &&
      item.status === COORDINATION_STATUS.ACCEPTED
  );

  return request
    ? structuredClone(request)
    : null;
}
