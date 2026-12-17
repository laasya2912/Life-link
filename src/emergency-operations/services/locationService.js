
function ensureGeolocation() {
  if (
    typeof navigator === "undefined" ||
    !navigator.geolocation
  ) {
    throw new Error(
      "Geolocation is not supported on this device."
    );
  }

  if (!globalThis.isSecureContext) {
    throw new Error(
      "GPS requires HTTPS or localhost."
    );
  }
}

export function normalizePosition(position) {
  const { coords, timestamp } = position;

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy,
    speed: coords.speed ?? null,
    heading: coords.heading ?? null,
    capturedAt: new Date(timestamp).toISOString(),
    source: "device_geolocation",
    isSimulation: false,
  };
}

function getLocationError(error) {
  switch (error.code) {
    case 1:
      return new Error(
        "Location permission denied. Enable location access."
      );

    case 2:
      return new Error(
        "Current location unavailable."
      );

    case 3:
      return new Error(
        "Location request timed out. Please retry."
      );

    default:
      return new Error(
        "Unable to retrieve device location."
      );
  }
}

export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    try {
      ensureGeolocation();

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve(normalizePosition(position));
        },

        (error) => {
          reject(getLocationError(error));
        },

        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    } catch (error) {
      reject(error);
    }
  });
}

export function startLocationTracking(
  onLocationUpdate,
  onError
) {
  ensureGeolocation();

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      onLocationUpdate(
        normalizePosition(position)
      );
    },

    (error) => {
      onError?.(getLocationError(error));
    },

    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 5000,
    }
  );

  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}

export function isLocationFresh(
  location,
  maxAgeSeconds = 30,
  currentTime = Date.now()
) {
  if (
    !location?.capturedAt ||
    !Number.isFinite(maxAgeSeconds) ||
    maxAgeSeconds <= 0
  ) {
    return false;
  }

  const timestamp = Date.parse(
    location.capturedAt
  );

  if (!Number.isFinite(timestamp)) {
    return false;
  }

  const age = currentTime - timestamp;

  return age >= 0 &&
    age <= maxAgeSeconds * 1000;
}

export function calculateDistanceKm(
  origin,
  destination
) {
  for (const location of [origin, destination]) {
    if (
      !Number.isFinite(location?.latitude) ||
      !Number.isFinite(location?.longitude) ||
      Math.abs(location.latitude) > 90 ||
      Math.abs(location.longitude) > 180
    ) {
      throw new Error("Invalid coordinates");
    }
  }

  const R = 6371;

  const toRadians = (degrees) =>
    degrees * Math.PI / 180;

  const lat1 = toRadians(origin.latitude);
  const lat2 = toRadians(destination.latitude);

  const deltaLat = toRadians(
    destination.latitude - origin.latitude
  );

  const deltaLon = toRadians(
    destination.longitude - origin.longitude
  );

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
    Math.cos(lat2) *
    Math.sin(deltaLon / 2) ** 2;

  const safeA = Math.min(1, Math.max(0, a));

  const c = 2 * Math.atan2(
    Math.sqrt(safeA),
    Math.sqrt(1 - safeA)
  );

  return R * c;
}
