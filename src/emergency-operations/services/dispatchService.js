
import {
  findEligibleAmbulances,
} from "../logic/ambulanceMatcher.js";

import {
  getRoadRoute,
} from "./routingService.js";

export async function findDispatchCandidates(
  incident,
  fleet,
  options = {}
) {
  const {
    allowSimulation = false,
    signal,
  } = options;

  if (!incident?.id || !incident?.location) {
    throw new Error("Valid incident location required.");
  }

  if (
    incident.isSimulation !== false &&
    !allowSimulation
  ) {
    throw new Error(
      "Simulated incident cannot enter real dispatch."
    );
  }

  const eligible = findEligibleAmbulances(
    incident.location,
    fleet,
    {
      maxRadiusKm: 25,
      maxLocationAgeSeconds: 60,
      allowSimulation,
    }
  );

  if (!eligible.length) {
    return {
      incidentId: incident.id,
      status: "NO_ELIGIBLE_AMBULANCE",
      candidates: [],
      recommended: null,
      requiresDispatcher: true,
    };
  }

  const candidates = [];

  // Limit public routing requests.
  for (const ambulance of eligible.slice(0, 3)) {
    if (signal?.aborted) {
      throw new Error("Dispatch search cancelled.");
    }

    try {
      const route = await getRoadRoute(
        ambulance.location,
        incident.location,
        signal
      );

      candidates.push({
        ...ambulance,
        roadDistanceKm: route.distanceKm,
        estimatedArrivalMinutes:
          route.durationMinutes,
        routeAvailable: true,
        liveTraffic: false,
      });

    } catch (error) {
      if (signal?.aborted) throw error;

      candidates.push({
        ...ambulance,
        roadDistanceKm: null,
        estimatedArrivalMinutes: null,
        routeAvailable: false,
        liveTraffic: false,
      });
    }
  }

  candidates.sort(
    (a, b) =>
      (a.estimatedArrivalMinutes ?? Infinity) -
      (b.estimatedArrivalMinutes ?? Infinity)
  );

  const recommended =
    candidates.find(
      (ambulance) => ambulance.routeAvailable
    ) || null;

  return {
    incidentId: incident.id,

    status: recommended
      ? "CANDIDATES_FOUND"
      : "MANUAL_COORDINATION_REQUIRED",

    candidates,
    recommended,
    requiresDispatcher: true,
    calculatedAt: new Date().toISOString(),
  };
}
