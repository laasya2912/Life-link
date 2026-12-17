
import {
  getRegisteredHospital,
} from "./hospitalRegistryService.js";

import {
  getAcceptedHospitalRequest,
} from "./hospitalCoordinationService.js";

export function createHandoverConfirmation(
  emergency,
  input
) {
  if (!emergency?.id || !emergency.incidentId) {
    throw new Error("Emergency record required.");
  }

  if (emergency.isSimulation !== true) {
    throw new Error("Only simulation is supported.");
  }

  if (emergency.status !== "Arrived at Hospital") {
    throw new Error(
      "Ambulance arrival must be recorded first."
    );
  }

  if (emergency.handoverConfirmation) {
    throw new Error("Patient handover already recorded.");
  }

  const hospital = getRegisteredHospital();

  if (!hospital || hospital.isSimulation !== true) {
    throw new Error("Demo hospital registration required.");
  }

  if (
    emergency.confirmedHospital?.id !== hospital.id
  ) {
    throw new Error("Receiving hospital mismatch.");
  }

  const coordination =
    getAcceptedHospitalRequest(emergency.incidentId);

  if (
    !coordination ||
    coordination.hospitalId !== hospital.id ||
    coordination.emergencyRequestId !== emergency.id ||
    coordination.ambulanceId !== emergency.ambulanceId ||
    coordination.id !==
      emergency.confirmedHospital.coordinationRequestId
  ) {
    throw new Error("Invalid hospital coordination record.");
  }

  const receivedBy = input?.receivedBy?.trim();
  const department = input?.department?.trim();

  if (!receivedBy) {
    throw new Error("Receiving staff name required.");
  }

  if (!department) {
    throw new Error("Receiving department required.");
  }

  if (input.patientReceived !== true) {
    throw new Error(
      "Patient receipt must be explicitly acknowledged."
    );
  }

  return {
    id: `HANDOVER-${crypto.randomUUID()}`,

    incidentId: emergency.incidentId,
    emergencyRequestId: emergency.id,

    ambulanceId: emergency.ambulanceId,

    hospitalId: hospital.id,
    hospitalName: hospital.name,

    coordinationRequestId: coordination.id,

    receivedBy,
    department,

    notes: input.notes?.trim() || "",

    patientReceived: true,

    receivedAt: new Date().toISOString(),

    isSimulation: true,
    officiallyVerified: false,
  };
}
