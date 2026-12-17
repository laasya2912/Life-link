
import {
  HOSPITAL_CAPABILITIES,
} from "../logic/clinicalHospitalMatcher.js";

import {
  validateLocation,
} from "../contracts/operationsContract.js";

let hospital = null;

function requireText(value, field) {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(`${field} is required.`);
  }

  return value.trim();
}

function validateBedCount(value, field) {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    throw new Error(`${field} is required.`);
  }

  const number = Number(value);

  if (
    !Number.isInteger(number) ||
    number < 0
  ) {
    throw new Error(`Invalid ${field}.`);
  }

  return number;
}

export function registerHospital(input) {
  if (hospital) {
    throw new Error(
      "A hospital is already registered in this session."
    );
  }

  const name = requireText(
    input.name,
    "Hospital name"
  );

  const address = requireText(
    input.address,
    "Hospital address"
  );

  const contactNumber = requireText(
    input.contactNumber,
    "Contact number"
  );

  const staffName = requireText(
    input.staffName,
    "Staff name"
  );

  if (
    !/^[+0-9 ()-]{7,20}$/.test(contactNumber)
  ) {
    throw new Error("Invalid contact number.");
  }

  if (!input.location) {
    throw new Error("Hospital location required.");
  }

  const { latitude, longitude } =
    input.location;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Invalid hospital location.");
  }

  hospital = {
    id: `DEMO-HOSP-${crypto.randomUUID()}`,

    name,
    address,
    contactNumber,
    staffName,

    latitude,
    longitude,

    verified: false,
    capabilitiesVerified: false,
    verificationStatus: "Pending",

    availability: null,
    emergencyDepartment: null,

    capabilities: [],

    totalEmergencyBeds: null,
    availableEmergencyBeds: null,

    totalICUBeds: null,
    availableICUBeds: null,

    resourceUpdatedAt: null,

    registeredAt: new Date().toISOString(),

    source: "Local Prototype Registry",

    isSimulation: true,
  };

  return structuredClone(hospital);
}

export function getRegisteredHospital() {
  return hospital
    ? structuredClone(hospital)
    : null;
}

export function updateHospitalResources(input) {
  if (!hospital) {
    throw new Error(
      "Register a hospital first."
    );
  }

  const updatedBy = requireText(
    input.updatedBy,
    "Staff name"
  );

  const totalEmergencyBeds = validateBedCount(
    input.totalEmergencyBeds,
    "total emergency beds"
  );

  const availableEmergencyBeds = validateBedCount(
    input.availableEmergencyBeds,
    "available emergency beds"
  );

  const totalICUBeds = validateBedCount(
    input.totalICUBeds,
    "total ICU beds"
  );

  const availableICUBeds = validateBedCount(
    input.availableICUBeds,
    "available ICU beds"
  );

  if (
    availableEmergencyBeds >
    totalEmergencyBeds
  ) {
    throw new Error(
      "Available emergency beds cannot exceed total beds."
    );
  }

  if (availableICUBeds > totalICUBeds) {
    throw new Error(
      "Available ICU beds cannot exceed total ICU beds."
    );
  }

  if (!Array.isArray(input.capabilities)) {
    throw new Error(
      "Hospital capabilities required."
    );
  }

  const capabilities = [
    ...new Set(input.capabilities),
  ];

  if (
    capabilities.some(
      capability =>
        !HOSPITAL_CAPABILITIES.includes(
          capability
        )
    )
  ) {
    throw new Error(
      "Unknown hospital capability."
    );
  }

  if (
    typeof input.emergencyDepartment !==
    "boolean"
  ) {
    throw new Error(
      "Emergency department status required."
    );
  }

  if (
    typeof input.availability !== "boolean"
  ) {
    throw new Error(
      "Hospital availability status required."
    );
  }

  if (
    input.availability &&
    !input.emergencyDepartment
  ) {
    throw new Error(
      "Emergency department must be operational to accept emergency requests."
    );
  }

  if (
    input.emergencyDepartment &&
    !capabilities.includes(
      "Emergency Department"
    )
  ) {
    capabilities.push(
      "Emergency Department"
    );
  }

  if (
    totalICUBeds > 0 &&
    !capabilities.includes("ICU")
  ) {
    throw new Error(
      "Select ICU capability when reporting ICU beds."
    );
  }

  hospital = {
    ...hospital,

    totalEmergencyBeds,
    availableEmergencyBeds,

    totalICUBeds,
    availableICUBeds,

    capabilities,

    emergencyDepartment:
      input.emergencyDepartment,

    availability:
      input.availability,

    resourceUpdatedBy: updatedBy,

    resourceUpdatedAt:
      new Date().toISOString(),

    capabilitiesVerified: false,
  };

  return structuredClone(hospital);
}

export function getHospitalResourceSummary() {
  if (!hospital) return null;

  const emergencyOccupancy =
    hospital.totalEmergencyBeds > 0
      ? Math.round(
          (
            (
              hospital.totalEmergencyBeds -
              hospital.availableEmergencyBeds
            ) /
            hospital.totalEmergencyBeds
          ) * 100
        )
      : null;

  const icuOccupancy =
    hospital.totalICUBeds > 0
      ? Math.round(
          (
            (
              hospital.totalICUBeds -
              hospital.availableICUBeds
            ) /
            hospital.totalICUBeds
          ) * 100
        )
      : null;

  return {
    hospitalId: hospital.id,

    emergencyOccupancy,
    icuOccupancy,

    availability: hospital.availability,

    verified: hospital.verified,

    capabilitiesVerified:
      hospital.capabilitiesVerified,

    resourceUpdatedAt:
      hospital.resourceUpdatedAt,

    isSimulation: true,
  };
}

export function resetHospitalRegistry() {
  hospital = null;
}
