
const OSRM_URL = "https://router.project-osrm.org";

function validateCoordinates(location) {
  if (
    !Number.isFinite(location?.latitude) ||
    !Number.isFinite(location?.longitude) ||
    Math.abs(location.latitude) > 90 ||
    Math.abs(location.longitude) > 180
  ) {
    throw new Error("Invalid route coordinates.");
  }
}

function coordinates(location) {
  validateCoordinates(location);

  return `${location.longitude},${location.latitude}`;
}

export async function getRoadRoute(
  origin,
  destination,
  signal
) {
  const start = coordinates(origin);
  const end = coordinates(destination);

  const url =
    `${OSRM_URL}/route/v1/driving/${start};${end}` +
    "?overview=full&geometries=geojson&steps=false";

  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(
      `Routing service unavailable (${response.status}).`
    );
  }

  const data = await response.json();

  if (
    data.code !== "Ok" ||
    !data.routes?.length
  ) {
    throw new Error("No road route found.");
  }

  const route = data.routes[0];

  return {
    distanceKm: route.distance / 1000,
    durationMinutes: route.duration / 60,

    geometry: route.geometry.coordinates.map(
      ([longitude, latitude]) => [
        latitude,
        longitude,
      ]
    ),

    source: "OSRM",
    liveTraffic: false,
    calculatedAt: new Date().toISOString(),
  };
}

export async function getHospitalTravelEstimates(
  origin,
  hospitals,
  signal
) {
  validateCoordinates(origin);

  if (!hospitals.length) return [];

  // Limit requests to the 10 closest mapped hospitals.
  const candidates = hospitals.slice(0, 10);

  const locations = [
    origin,
    ...candidates,
  ].map(coordinates).join(";");

  const destinations = candidates
    .map((_, index) => index + 1)
    .join(";");

  const url =
    `${OSRM_URL}/table/v1/driving/${locations}` +
    `?sources=0&destinations=${destinations}` +
    "&annotations=duration,distance";

  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(
      `Travel estimates unavailable (${response.status}).`
    );
  }

  const data = await response.json();

  if (data.code !== "Ok") {
    throw new Error("Unable to calculate travel estimates.");
  }

  return candidates
    .map((hospital, index) => {
      const distance = data.distances?.[0]?.[index];
      const duration = data.durations?.[0]?.[index];

      return {
        ...hospital,

        roadDistanceKm: Number.isFinite(distance)
          ? distance / 1000
          : null,

        estimatedTravelMinutes:
          Number.isFinite(duration)
            ? duration / 60
            : null,

        routingSource: "OSRM",
        liveTraffic: false,
      };
    })
    .sort(
      (a, b) =>
        (a.estimatedTravelMinutes ?? Infinity) -
        (b.estimatedTravelMinutes ?? Infinity)
    );
}
