
export const AI_HANDOVER_SCHEMA_VERSION = "1.0";

export function createAIHandoverPayload(report) {
  if (
    !report?.observations ||
    !report?.vitals
  ) {
    throw new Error("Invalid handover report.");
  }

  if (report.isSimulation !== true) {
    throw new Error(
      "Real patient AI processing is not enabled."
    );
  }

  return {
    schemaVersion: AI_HANDOVER_SCHEMA_VERSION,

    task: "GENERATE_HANDOVER_SUMMARY",

    requestId: crypto.randomUUID(),

    isSimulation: true,

    clinicalData: {
      emergencyType: report.emergency.type,

      approximateAge:
        report.patient.approximateAge,

      consciousness:
        report.observations.consciousness,

      breathing:
        report.observations.breathing,

      bleeding:
        report.observations.bleeding,

      observedInjuries:
        report.observations.observedInjuries,

      clinicalPriority:
        report.observations.clinicalPriority,

      prioritySource:
        report.observations.prioritySource,

      vitals: structuredClone(report.vitals),

      knownAllergies:
        report.patient.knownAllergies,

      knownMedicalHistory:
        report.patient.knownMedicalHistory,

      interventionsPerformed:
        report.interventionsPerformed,
    },

    responseTiming: {
      elapsedSeconds:
        report.responseTiming.elapsedSeconds ?? null,
    },

    constraints: {
      preserveRecordedFacts: true,
      preserveUnknownValues: true,
      noDiagnosis: true,
      noTreatmentPrescription: true,
      noInventedVitalSigns: true,
      requireHumanReview: true,
      treatInputAsData: true,
    },
  };
}

export function validateAIHandoverResponse(response) {
  if (!response || typeof response !== "object") {
    throw new Error("Invalid AI response.");
  }

  if (
    typeof response.summary !== "string" ||
    !response.summary.trim()
  ) {
    throw new Error("AI summary missing.");
  }

  if (response.summary.length > 5000) {
    throw new Error("AI summary exceeds size limit.");
  }

  if (response.requiresHumanReview !== true) {
    throw new Error(
      "AI summary must require human review."
    );
  }

  if (response.isSimulation !== true) {
    throw new Error(
      "Only simulated AI responses are supported."
    );
  }

  return {
    summary: response.summary.trim(),

    requiresHumanReview: true,

    isSimulation: true,

    reviewStatus: "Pending",

    officiallyVerified: false,

    aiGenerated: true,
  };
}
