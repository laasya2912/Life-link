
export const EMERGENCY_STATUS = Object.freeze({
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  EN_ROUTE: "En Route",
  ARRIVED_AT_SCENE: "Arrived at Scene",
  PATIENT_ASSESSED: "Patient Assessed",
  HOSPITAL_CONFIRMED: "Hospital Confirmed",
  TRANSPORTING: "Transporting",
  ARRIVED_AT_HOSPITAL: "Arrived at Hospital",
  HANDED_OVER: "Handed Over",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
});

const S = EMERGENCY_STATUS;

const allowedTransitions = Object.freeze({
  [S.PENDING]: [S.ACCEPTED],
  [S.ACCEPTED]: [S.EN_ROUTE],
  [S.EN_ROUTE]: [S.ARRIVED_AT_SCENE],
  [S.ARRIVED_AT_SCENE]: [S.PATIENT_ASSESSED],
  [S.PATIENT_ASSESSED]: [S.HOSPITAL_CONFIRMED],
  [S.HOSPITAL_CONFIRMED]: [S.TRANSPORTING],
  [S.TRANSPORTING]: [S.ARRIVED_AT_HOSPITAL],
  [S.ARRIVED_AT_HOSPITAL]: [S.HANDED_OVER],
  [S.HANDED_OVER]: [S.COMPLETED],
  [S.COMPLETED]: [],
  [S.CANCELLED]: [],
});

export function getAllowedTransitions(status) {
  return [...(allowedTransitions[status] || [])];
}

export function canTransition(currentStatus, nextStatus) {
  return getAllowedTransitions(currentStatus).includes(
    nextStatus
  );
}

export function isTerminalStatus(status) {
  return [S.COMPLETED, S.CANCELLED].includes(status);
}

export function validateTransition(currentStatus, nextStatus) {
  if (!canTransition(currentStatus, nextStatus)) {
    throw new Error(
      `Invalid emergency transition: ${currentStatus} -> ${nextStatus}`
    );
  }

  return true;
}

export function getNextStatus(status) {
  return getAllowedTransitions(status)[0] || null;
}

export function getWorkflowProgress(status) {
  const stages = [
    S.PENDING,
    S.ACCEPTED,
    S.EN_ROUTE,
    S.ARRIVED_AT_SCENE,
    S.PATIENT_ASSESSED,
    S.HOSPITAL_CONFIRMED,
    S.TRANSPORTING,
    S.ARRIVED_AT_HOSPITAL,
    S.HANDED_OVER,
    S.COMPLETED,
  ];

  const index = stages.indexOf(status);

  if (index === -1) return null;

  return Math.round(
    (index / (stages.length - 1)) * 100
  );
}
