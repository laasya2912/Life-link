
import {
  calculateGoldenHour,
  formatElapsedTime,
} from "./goldenHour.js";

function displayValue(value, unit = "") {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not recorded";
  }

  return `${value}${unit ? ` ${unit}` : ""}`;
}

export function createHandoverReport(
  emergency,
  currentTime = Date.now()
) {
  if (!emergency?.incidentId) {
    throw new Error("Valid emergency required.");
  }

  if (!emergency.assessment) {
    throw new Error(
      "Patient assessment is not available."
    );
  }

  const assessment = emergency.assessment;

  if (
    assessment.incidentId !== emergency.incidentId
  ) {
    throw new Error("Assessment incident mismatch.");
  }

  const vitals = assessment.vitals || {};

  const tracker = calculateGoldenHour(
    emergency,
    currentTime
  );

  const hospital = emergency.confirmedHospital;

  return {
    schemaVersion: "1.0",

    reportType: "PREHOSPITAL_HANDOVER",

    incidentId: emergency.incidentId,

    requestId: emergency.id || null,

    generatedAt:
      new Date(currentTime).toISOString(),

    emergency: {
      type: emergency.emergencyType || "Unknown",
      status: emergency.status || "Unknown",
      ambulanceId: emergency.ambulanceId || null,
      locationLabel:
        emergency.locationLabel || "Unknown",
    },

    patient: {
      name:
        assessment.patientName || "Unknown Patient",

      approximateAge:
        assessment.approximateAge ?? null,

      knownAllergies:
        assessment.knownAllergies || "Unknown",

      knownMedicalHistory:
        assessment.knownMedicalHistory || "Unknown",
    },

    observations: {
      consciousness:
        assessment.consciousness,

      breathing:
        assessment.breathing,

      bleeding:
        assessment.bleeding,

      observedInjuries:
        assessment.observedInjuries || "Not recorded",

      clinicalPriority:
        assessment.clinicalPriority,

      prioritySource:
        assessment.prioritySource || "Operator Entered",
    },

    vitals: {
      heartRate: vitals.heartRate ?? null,

      oxygenSaturation:
        vitals.oxygenSaturation ?? null,

      respiratoryRate:
        vitals.respiratoryRate ?? null,

      systolicBP:
        vitals.systolicBP ?? null,

      diastolicBP:
        vitals.diastolicBP ?? null,
    },

    interventionsPerformed:
      assessment.interventionsPerformed ||
      "Not recorded",

    assessment: {
      id: assessment.id,
      assessedAt: assessment.assessedAt,
      assessorName: assessment.assessorName,
    },

    destination: hospital
      ? {
          id: hospital.id,
          name: hospital.name,
          confirmationStatus: "Confirmed",
        }
      : {
          id: null,
          name: null,
          confirmationStatus: "Not confirmed",
        },

    responseTiming: tracker.available
      ? {
          available: true,
          startedAt: tracker.startedAt,
          timeSource: tracker.timeSource,
          elapsedSeconds: tracker.elapsedSeconds,
          durations: tracker.durations,
          milestones: tracker.milestones,
        }
      : {
          available: false,
          reason: tracker.reason,
        },

    isSimulation:
      emergency.isSimulation !== false ||
      assessment.isSimulation !== false,

    reviewStatus: "Pending",

    officiallyVerified: false,

    aiGenerated: false,
  };
}

export function formatHandoverReport(report) {
  if (!report?.incidentId) {
    throw new Error("Invalid handover report.");
  }

  const patient = report.patient;
  const observations = report.observations;
  const vitals = report.vitals;

  const lines = [
    "LIFELINK AI — PREHOSPITAL HANDOVER",

    report.isSimulation
      ? "SIMULATION — NOT A VERIFIED CLINICAL RECORD"
      : "PENDING AUTHORIZED CLINICAL REVIEW",

    "",

    `Incident ID: ${report.incidentId}`,
    `Emergency: ${report.emergency.type}`,
    `Status: ${report.emergency.status}`,

    `Ambulance: ${
      report.emergency.ambulanceId || "Unknown"
    }`,

    "",
    "PATIENT INFORMATION",

    `Patient: ${patient.name}`,

    `Approximate age: ${
      displayValue(patient.approximateAge, "years")
    }`,

    `Allergies: ${patient.knownAllergies}`,

    `Medical history: ${patient.knownMedicalHistory}`,

    "",
    "PATIENT OBSERVATIONS",

    `Consciousness: ${observations.consciousness}`,
    `Breathing: ${observations.breathing}`,
    `Bleeding: ${observations.bleeding}`,
    `Observed injuries: ${observations.observedInjuries}`,

    `Clinical priority: ${
      observations.clinicalPriority
    } (operator entered)`,

    "",
    "RECORDED VITAL SIGNS",

    `Heart rate: ${
      displayValue(vitals.heartRate, "bpm")
    }`,

    `SpO2: ${
      displayValue(vitals.oxygenSaturation, "%")
    }`,

    `Respiratory rate: ${
      displayValue(vitals.respiratoryRate, "/min")
    }`,

    `Systolic BP: ${
      displayValue(vitals.systolicBP, "mmHg")
    }`,

    `Diastolic BP: ${
      displayValue(vitals.diastolicBP, "mmHg")
    }`,

    "",
    "INTERVENTIONS ALREADY PERFORMED",

    report.interventionsPerformed,

    "",
    "RESPONSE TIMING",

    report.responseTiming.available
      ? `Elapsed time: ${
          formatElapsedTime(
            report.responseTiming.elapsedSeconds
          )
        }`
      : "Response timing unavailable",

    "",
    "RECEIVING HOSPITAL",

    report.destination.name ||
      "Hospital not confirmed",

    "",
    `Assessor: ${report.assessment.assessorName}`,

    `Assessment time: ${
      report.assessment.assessedAt
    }`,

    `Review status: ${report.reviewStatus}`,

    "",
    "This report records supplied observations.",
    "It does not provide diagnosis or treatment instructions.",
  ];

  return lines.join("\n");
}
