
import {
  calculateDistanceKm,
  isLocationFresh,
} from "../services/locationService.js";

export function findEligibleAmbulances(
  accidentLocation,
  ambulances,
  options = {}
) {
  const {
    maxRadiusKm = 25,
    maxLocationAgeSeconds = 60,
    allowSimulation = false,
    requiredType = null,
    currentTime = Date.now(),
  } = options;

  if (!Array.isArray(ambulances)) {
    throw new Error("Invalid ambulance records.");
  }

  if (
    !Number.isFinite(maxRadiusKm) ||
    maxRadiusKm <= 0
  ) {
    throw new Error("Invalid search radius.");
  }

  calculateDistanceKm(
    accidentLocation,
    accidentLocation
  );

  return ambulances
    .filter((ambulance) => {
      if (!ambulance.id) return false;

      if (ambulance.status !== "Available") {
        return false;
      }

      if (ambulance.activeIncidentId) {
        return false;
      }

      if (
        ambulance.isSimulation &&
        !allowSimulation
      ) {
        return false;
      }

      if (ambulance.verified !== true) {
        return false;
      }

      if (
        requiredType &&
        ambulance.type !== requiredType
      ) {
        return false;
      }

      if (!ambulance.location) {
        return false;
      }

      if (
        !isLocationFresh(
          ambulance.location,
          maxLocationAgeSeconds,
          currentTime
        )
      ) {
        return false;
      }

      return true;
    })
    .map((ambulance) => {
      try {
        const distanceKm = calculateDistanceKm(
          accidentLocation,
          ambulance.location
        );

        return {
          ...ambulance,
          distanceKm,
          distanceType: "straight_line",
          estimatedArrivalMinutes: null,
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter(
      (ambulance) =>
        ambulance.distanceKm <= maxRadiusKm
    )
    .sort(
      (a, b) => a.distanceKm - b.distanceKm
    );
}

export function selectNearestAmbulance(
  accidentLocation,
  ambulances,
  options = {}
) {
  const eligible = findEligibleAmbulances(
    accidentLocation,
    ambulances,
    options
  );

  return eligible[0] || null;
}
