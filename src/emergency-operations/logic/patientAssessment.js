
export const CONSCIOUSNESS_LEVELS = Object.freeze([
  "Alert",
  "Responds to Voice",
  "Responds to Pain",
  "Unresponsive",
  "Not Assessed",
]);

export const BREATHING_STATUS = Object.freeze([
  "Normal",
  "Abnormal",
  "Absent",
  "Not Assessed",
]);

export const BLEEDING_STATUS = Object.freeze([
  "None Observed",
  "Present",
  "Severe",
  "Not Assessed",
]);

export const CLINICAL_PRIORITIES = Object.freeze([
  "Not Assigned",
  "Low",
  "Moderate",
  "High",
  "Critical",
]);

function optionalNumber(value, field, min, max) {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return null;
  }

  if (
    !["number", "string"].includes(typeof value) ||
    String(value).trim() === ""
  ) {
    throw new Error(`Invalid ${field}.`);
  }

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < min ||
    number > max
  ) {
    throw new Error(`Invalid ${field}.`);
  }

  return number;
}

function validateOption(value, options, field) {
  if (!options.includes(value)) {
    throw new Error(`Invalid ${field}.`);
  }

  return value;
}

export function createPatientAssessment(
  incidentId,
  input
) {
  if (
    typeof incidentId !== "string" ||
    !incidentId.trim()
  ) {
    throw new Error("Incident ID required.");
  }

  if (!input || typeof input !== "object") {
    throw new Error("Assessment details required.");
  }

  const assessorName = input.assessorName?.trim();

  if (!assessorName) {
    throw new Error("Assessor name required.");
  }

  const assessment = {
    id: crypto.randomUUID(),
    incidentId,

    patientName:
      input.patientName?.trim() || "Unknown Patient",

    approximateAge: optionalNumber(
      input.approximateAge,
      "patient age",
      0,
      130
    ),

    consciousness: validateOption(
      input.consciousness,
      CONSCIOUSNESS_LEVELS,
      "consciousness level"
    ),

    breathing: validateOption(
      input.breathing,
      BREATHING_STATUS,
      "breathing status"
    ),

    bleeding: validateOption(
      input.bleeding,
      BLEEDING_STATUS,
      "bleeding status"
    ),

    vitals: {
      heartRate: optionalNumber(
        input.heartRate,
        "heart rate",
        0,
        350
      ),

      oxygenSaturation: optionalNumber(
        input.oxygenSaturation,
        "oxygen saturation",
        0,
        100
      ),

      respiratoryRate: optionalNumber(
        input.respiratoryRate,
        "respiratory rate",
        0,
        150
      ),

      systolicBP: optionalNumber(
        input.systolicBP,
        "systolic blood pressure",
        0,
        350
      ),

      diastolicBP: optionalNumber(
        input.diastolicBP,
        "diastolic blood pressure",
        0,
        250
      ),
    },

    observedInjuries:
      input.observedInjuries?.trim() || "",

    knownAllergies:
      input.knownAllergies?.trim() || "Unknown",

    knownMedicalHistory:
      input.knownMedicalHistory?.trim() || "Unknown",

    interventionsPerformed:
      input.interventionsPerformed?.trim() || "",

    clinicalPriority: validateOption(
      input.clinicalPriority,
      CLINICAL_PRIORITIES,
      "clinical priority"
    ),

    prioritySource: "Operator Entered",

    assessorName,

    assessedAt: new Date().toISOString(),

    isSimulation: true,

    officiallyVerified: false,
  };

  const { systolicBP, diastolicBP } =
    assessment.vitals;

  if (
    systolicBP !== null &&
    diastolicBP !== null &&
    diastolicBP > systolicBP
  ) {
    throw new Error(
      "Recheck blood pressure readings."
    );
  }

  return assessment;
}

export function getAssessmentCompleteness(
  assessment
) {
  const observations = [
    assessment.consciousness,
    assessment.breathing,
    assessment.bleeding,
  ];

  const recordedObservations =
    observations.filter(
      value => value !== "Not Assessed"
    ).length;

  const vitals = Object.values(
    assessment.vitals
  );

  const recordedVitals = vitals.filter(
    value => value !== null
  ).length;

  return {
    recordedObservations,
    totalObservations: observations.length,
    recordedVitals,
    totalVitals: vitals.length,

    missingVitals: Object.entries(
      assessment.vitals
    )
      .filter(([, value]) => value === null)
      .map(([key]) => key),

    priorityAssigned:
      assessment.clinicalPriority !== "Not Assigned",
  };
}
