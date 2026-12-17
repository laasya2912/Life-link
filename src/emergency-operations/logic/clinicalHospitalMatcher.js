
export const HOSPITAL_CAPABILITIES = Object.freeze([
  "Emergency Department",
  "Trauma Care",
  "ICU",
  "Cardiology",
  "Neurology",
  "Neurosurgery",
  "Orthopedics",
  "General Surgery",
  "Pediatrics",
  "Burn Care",
  "Blood Bank",
  "CT Scan",
]);

export function createClinicalRequirements(input = {}) {
  const capabilities = input.requiredCapabilities || [];

  if (!Array.isArray(capabilities)) {
    throw new Error("Invalid clinical requirements.");
  }

  const uniqueCapabilities = [
    ...new Set(capabilities),
  ];

  if (
    uniqueCapabilities.some(
      capability =>
        !HOSPITAL_CAPABILITIES.includes(capability)
    )
  ) {
    throw new Error("Unknown hospital capability.");
  }

  const selectedBy = input.selectedBy?.trim();

  if (!selectedBy) {
    throw new Error("Operator name required.");
  }

  return {
    requiredCapabilities: [
      ...new Set([
        "Emergency Department",
        ...uniqueCapabilities,
      ]),
    ],

    requiresICU: input.requiresICU === true,

    notes: input.notes?.trim() || "",

    selectedBy,

    source: "Operator Entered",

    createdAt: new Date().toISOString(),

    isSimulation: true,
  };
}

export function isResourceInformationFresh(
  updatedAt,
  maxAgeMinutes = 15,
  currentTime = Date.now()
) {
  const timestamp = Date.parse(updatedAt);

  if (
    !Number.isFinite(timestamp) ||
    !Number.isFinite(currentTime) ||
    !Number.isFinite(maxAgeMinutes) ||
    maxAgeMinutes <= 0
  ) {
    return false;
  }

  const age = currentTime - timestamp;

  return (
    age >= 0 &&
    age <= maxAgeMinutes * 60000
  );
}

export function evaluateHospital(
  hospital,
  requirements,
  options = {}
) {
  const {
    allowSimulation = false,
    maxResourceAgeMinutes = 15,
    currentTime = Date.now(),
  } = options;

  if (!hospital?.id || !hospital?.name) {
    throw new Error("Invalid hospital record.");
  }

  const reasons = [];

  if (
    hospital.isSimulation !== false &&
    !allowSimulation
  ) {
    reasons.push("Simulation hospital excluded");
  }

  if (hospital.verified !== true) {
    reasons.push("Hospital identity not verified");
  }

  if (hospital.capabilitiesVerified !== true) {
    reasons.push("Hospital capabilities not verified");
  }

  if (hospital.availability !== true) {
    reasons.push(
      hospital.availability === false
        ? "Hospital unavailable"
        : "Hospital availability unknown"
    );
  }

  if (
    !isResourceInformationFresh(
      hospital.resourceUpdatedAt,
      maxResourceAgeMinutes,
      currentTime
    )
  ) {
    reasons.push(
      "Resource information missing or outdated"
    );
  }

  const capabilities = Array.isArray(
    hospital.capabilities
  )
    ? hospital.capabilities
    : [];

  const missingCapabilities =
    requirements.requiredCapabilities.filter(
      capability =>
        !capabilities.includes(capability)
    );

  if (missingCapabilities.length > 0) {
    reasons.push(
      `Required capabilities not confirmed: ${
        missingCapabilities.join(", ")
      }`
    );
  }

  if (requirements.requiresICU) {
    if (
      !Number.isInteger(hospital.availableICUBeds) ||
      hospital.availableICUBeds <= 0
    ) {
      reasons.push("ICU availability not confirmed");
    }
  }

  const estimatedTravelMinutes =
    Number.isFinite(hospital.estimatedTravelMinutes) &&
    hospital.estimatedTravelMinutes >= 0

      ? hospital.estimatedTravelMinutes
      : null;

  return {
    ...structuredClone(hospital),

    eligible: reasons.length === 0,

    reasons,

    missingCapabilities,

    estimatedTravelMinutes,

    requiresHospitalConfirmation: true,

    automaticallyAssigned: false,
  };
}

export function rankClinicalHospitals(
  hospitals,
  requirements,
  options = {}
) {
  if (!Array.isArray(hospitals)) {
    throw new Error("Hospital records required.");
  }

  if (
    !Array.isArray(
      requirements?.requiredCapabilities
    )
  ) {
    throw new Error(
      "Clinical requirements required."
    );
  }

  if (
    requirements.isSimulation !== false &&
    options.allowSimulation !== true
  ) {
    throw new Error(
      "Simulation requirements are not enabled."
    );
  }

  const evaluated = hospitals.map(
    hospital =>
      evaluateHospital(
        hospital,
        requirements,
        options
      )
  );

  const eligible = evaluated
    .filter(hospital => hospital.eligible)
    .sort((a, b) => {
      const aTime =
        a.estimatedTravelMinutes ?? Infinity;

      const bTime =
        b.estimatedTravelMinutes ?? Infinity;

      if (aTime === bTime) return 0;

      return aTime - bTime;
    });

  const excluded = evaluated.filter(
    hospital => !hospital.eligible
  );

  const recommended = eligible.find(
    hospital =>
      hospital.estimatedTravelMinutes !== null
  ) || null;

  return {
    status: recommended
      ? "CANDIDATES_FOUND"
      : "MANUAL_COORDINATION_REQUIRED",

    eligible,

    excluded,

    recommended,

    requiresHumanDecision: true,

    requiresHospitalConfirmation: true,

    automaticallyAssigned: false,

    calculatedAt: new Date().toISOString(),
  };
}
