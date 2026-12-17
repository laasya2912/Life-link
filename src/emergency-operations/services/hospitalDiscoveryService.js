
import {
  calculateDistanceKm,
} from "./locationService.js";

const OVERPASS_URL =
  "https://overpass-api.de/api/interpreter";

export async function discoverNearbyHospitals(
  location,
  radiusKm = 10,
  signal
) {
  const { latitude, longitude } = location;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error("Invalid search location.");
  }

  if (
    !Number.isFinite(radiusKm) ||
    radiusKm <= 0 ||
    radiusKm > 25
  ) {
    throw new Error("Invalid search radius.");
  }

  const radius = Math.round(radiusKm * 1000);

  const query = `
    [out:json][timeout:25];
    (
      nwr["amenity"="hospital"]
        (around:${radius},${latitude},${longitude});

      nwr["healthcare"="hospital"]
        (around:${radius},${latitude},${longitude});
    );
    out center;
  `;

  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    body: new URLSearchParams({
      data: query,
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Hospital discovery unavailable (${response.status}). Try again later.`
    );
  }

  const data = await response.json();

  if (!Array.isArray(data.elements)) {
    throw new Error("Invalid hospital data received.");
  }

  const hospitals = data.elements
    .map((element) => {
      const tags = element.tags || {};

      const lat =
        element.lat ?? element.center?.lat;

      const lon =
        element.lon ?? element.center?.lon;

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon)
      ) {
        return null;
      }

      const hospitalLocation = {
        latitude: lat,
        longitude: lon,
      };

      const address = [
        tags["addr:housenumber"],
        tags["addr:street"],
        tags["addr:suburb"],
        tags["addr:city"],
      ]
        .filter(Boolean)
        .join(", ");

      return {
        id: `${element.type}-${element.id}`,

        name:
          tags.name ||
          tags["name:en"] ||
          "Unnamed mapped hospital",

        latitude: lat,
        longitude: lon,

        address:
          address || "Address not listed",

        phone:
          tags["contact:phone"] ||
          tags.phone ||
          null,

        emergencyDepartment:
          tags.emergency === "yes"
            ? "Listed in map data"
            : tags.emergency === "no"
              ? "Not listed as available"
              : "Unverified",

        specialties:
          tags["healthcare:speciality"] || null,

        distanceKm: calculateDistanceKm(
          location,
          hospitalLocation
        ),

        availability: null,
        availableBeds: null,
        availableICUBeds: null,

        source: "OpenStreetMap",
        verified: false,
        isSimulation: false,
      };
    })
    .filter(Boolean)
    .filter((hospital) =>
      hospital.distanceKm <= radiusKm
    );

  return hospitals.sort(
    (a, b) => a.distanceKm - b.distanceKm
  );
}

export function getHospitalNavigationUrl(hospital) {
  const params = new URLSearchParams({
    api: "1",
    destination:
      `${hospital.latitude},${hospital.longitude}`,
    travelmode: "driving",
    dir_action: "navigate",
  });

  return (
    "https://www.google.com/maps/dir/?" +
    params.toString()
  );
}
