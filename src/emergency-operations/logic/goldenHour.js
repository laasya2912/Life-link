
export const GOLDEN_HOUR_SECONDS = 3600;

export const RESPONSE_MILESTONES = Object.freeze([
  "Accepted",
  "En Route",
  "Arrived at Scene",
  "Patient Assessed",
  "Hospital Confirmed",
  "Transporting",
  "Arrived at Hospital",
  "Handed Over",
  "Completed",
]);

function parseTimestamp(value) {
  if (!value) return null;

  const timestamp = Date.parse(value);

  return Number.isFinite(timestamp)
    ? timestamp
    : null;
}

export function formatElapsedTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "--:--:--";
  }

  const total = Math.floor(seconds);

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;

  return [hours, minutes, remaining]
    .map(value => String(value).padStart(2, "0"))
    .join(":");
}

export function calculateGoldenHour(
  emergency,
  currentTime = Date.now()
) {
  if (!emergency) {
    throw new Error("Emergency record required.");
  }

  if (!Number.isFinite(currentTime)) {
    throw new Error("Invalid current time.");
  }

  const detectedAt =
    parseTimestamp(emergency.detectedAt);

  const createdAt =
    parseTimestamp(emergency.createdAt);

  const startTime = detectedAt ?? createdAt;

  const timeSource =
    detectedAt !== null
      ? "Incident detection"
      : "Incident record creation";

  if (startTime === null || startTime > currentTime) {
    return {
      available: false,
      reason: "Valid incident start time unavailable.",
    };
  }

  const timeline = Array.isArray(emergency.timeline)
    ? emergency.timeline
    : [];

  function findEvent(status) {
    const timestamps = timeline
      .filter(event => event.status === status)
      .map(event => parseTimestamp(event.timestamp))
      .filter(timestamp =>
        timestamp !== null &&
        timestamp >= startTime &&
        timestamp <= currentTime
      )
      .sort((a, b) => a - b);

    return timestamps[0] ?? null;
  }

  const handoverTime = findEvent("Handed Over");

  const cancelledTime =
    emergency.status === "Cancelled"
      ? findEvent("Cancelled")
      : null;

  const endTime =
    handoverTime ?? cancelledTime ?? currentTime;

  const elapsedSeconds = Math.floor(
    (endTime - startTime) / 1000
  );

  const remainingSeconds = Math.max(
    0,
    GOLDEN_HOUR_SECONDS - elapsedSeconds
  );

  const referenceProgress = Math.min(
    100,
    (elapsedSeconds / GOLDEN_HOUR_SECONDS) * 100
  );

  const milestones = RESPONSE_MILESTONES.map(status => {
    const timestamp = findEvent(status);

    return {
      status,
      recorded: timestamp !== null,

      timestamp:
        timestamp !== null
          ? new Date(timestamp).toISOString()
          : null,

      elapsedSeconds:
        timestamp !== null
          ? Math.floor((timestamp - startTime) / 1000)
          : null,
    };
  });

  function durationBetween(from, to) {
    if (
      from === null ||
      to === null ||
      to < from
    ) {
      return null;
    }

    return Math.floor((to - from) / 1000);
  }

  const accepted = findEvent("Accepted");
  const departed = findEvent("En Route");
  const arrived = findEvent("Arrived at Scene");
  const assessed = findEvent("Patient Assessed");
  const hospital = findEvent("Hospital Confirmed");
  const transporting = findEvent("Transporting");
  const hospitalArrival = findEvent("Arrived at Hospital");

  return {
    available: true,

    incidentId: emergency.incidentId,

    startedAt: new Date(startTime).toISOString(),

    timeSource,

    elapsedSeconds,
    remainingSeconds,
    referenceProgress,

    referenceExceeded:
      elapsedSeconds >= GOLDEN_HOUR_SECONDS,

    handoverRecorded:
      handoverTime !== null,

    trackingStopped:
      handoverTime !== null ||
      cancelledTime !== null,

    isSimulation:
      emergency.isSimulation !== false,

    milestones,

    durations: {
      acceptanceDelay:
        durationBetween(startTime, accepted),

      mobilizationDelay:
        durationBetween(accepted, departed),

      sceneTravelTime:
        durationBetween(departed, arrived),

      assessmentTime:
        durationBetween(arrived, assessed),

      hospitalCoordinationTime:
        durationBetween(assessed, hospital),

      transportTime:
        durationBetween(transporting, hospitalArrival),

      handoverDelay:
        durationBetween(hospitalArrival, handoverTime),

      totalResponseTime:
        durationBetween(startTime, handoverTime),
    },
  };
}
