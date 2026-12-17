
export const FAILURE_TYPES = Object.freeze({
  AMBULANCE_DECLINED: "AMBULANCE_DECLINED",
  AMBULANCE_TIMEOUT: "AMBULANCE_TIMEOUT",
  NO_AMBULANCE_AVAILABLE: "NO_AMBULANCE_AVAILABLE",
  GPS_UNAVAILABLE: "GPS_UNAVAILABLE",
  NETWORK_DISCONNECTED: "NETWORK_DISCONNECTED",
  HOSPITAL_REJECTED: "HOSPITAL_REJECTED",
  HOSPITAL_TIMEOUT: "HOSPITAL_TIMEOUT",
  AI_UNAVAILABLE: "AI_UNAVAILABLE",
});

const failurePolicies = Object.freeze({
  AMBULANCE_DECLINED: {
    priority: "High",
    action: "REASSIGN_AMBULANCE",
    notifyDispatcher: true,
    message: "Find another eligible ambulance.",
  },

  AMBULANCE_TIMEOUT: {
    priority: "High",
    action: "REASSIGN_AMBULANCE",
    notifyDispatcher: true,
    message: "Ambulance response timeout. Reassignment required.",
  },

  NO_AMBULANCE_AVAILABLE: {
    priority: "Critical",
    action: "MANUAL_DISPATCH",
    notifyDispatcher: true,
    message: "No available ambulance. Manual coordination required.",
  },

  GPS_UNAVAILABLE: {
    priority: "High",
    action: "REQUEST_MANUAL_LOCATION",
    notifyDispatcher: true,
    message: "GPS unavailable. Verify location manually.",
  },

  NETWORK_DISCONNECTED: {
    priority: "High",
    action: "RETRY_AND_MANUAL_CONTACT",
    notifyDispatcher: true,
    message: "Connection lost. Retry and use approved communication fallback.",
  },

  HOSPITAL_REJECTED: {
    priority: "High",
    action: "FIND_ALTERNATIVE_HOSPITAL",
    notifyDispatcher: true,
    message: "Find another clinically suitable hospital.",
  },

  HOSPITAL_TIMEOUT: {
    priority: "High",
    action: "ESCALATE_HOSPITAL_COORDINATION",
    notifyDispatcher: true,
    message: "Hospital response pending. Manual coordination required.",
  },

  AI_UNAVAILABLE: {
    priority: "Warning",
    action: "CONTINUE_STANDARD_WORKFLOW",
    notifyDispatcher: false,
    message: "AI unavailable. Continue approved emergency procedures.",
  },
});

export function getFailurePolicy(failureType) {
  if (!Object.hasOwn(failurePolicies, failureType)) {
    throw new Error("Unknown failure type");
  }

  return structuredClone(failurePolicies[failureType]);
}

export function createEscalation(incidentId, failureType) {
  if (
    typeof incidentId !== "string" ||
    !incidentId.trim()
  ) {
    throw new Error("Incident ID is required");
  }

  const policy = getFailurePolicy(failureType);

  return {
    id: crypto.randomUUID(),
    incidentId,
    failureType,
    ...policy,
    status: "Open",
    createdAt: new Date().toISOString(),
    resolvedAt: null,
    isSimulation: true,
  };
}

export function hasResponseTimedOut(
  requestedAt,
  timeoutSeconds,
  currentTime = Date.now()
) {
  const startTime = Date.parse(requestedAt);

  if (!Number.isFinite(startTime)) {
    throw new Error("Invalid request timestamp");
  }

  if (
    !Number.isFinite(timeoutSeconds) ||
    timeoutSeconds <= 0
  ) {
    throw new Error("Invalid timeout duration");
  }

  if (
    !Number.isFinite(currentTime) ||
    currentTime < startTime
  ) {
    throw new Error("Invalid current time");
  }

  return currentTime - startTime >= timeoutSeconds * 1000;
}
