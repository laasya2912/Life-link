
import assert from "node:assert/strict";

import {
  getAmbulance,
  getEmergencyRequests,
  getActiveEmergency,
  acceptEmergency,
  updateEmergencyStatus,
  submitPatientAssessment,
  getEmergencyTimeline,
  resetOperationsDemo,
} from "../services/operationsService.js";

import {
  createPatientAssessment,
} from "../logic/patientAssessment.js";

import {
  EMERGENCY_STATUS as S,
} from "../logic/emergencyWorkflow.js";

let passed = 0;
let failed = 0;

function test(name, callback) {
  try {
    callback();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL: ${name}`);
    console.log(error.message);
  }
}

resetOperationsDemo();

const request = getEmergencyRequests().find(
  item => item.status === "Pending"
);

if (!request) {
  throw new Error("No demo emergency request found.");
}

const requestId = request.id;

const assessment = createPatientAssessment(
  request.incidentId,
  {
    patientName: "",
    approximateAge: 30,
    assessorName: "Demo Paramedic",
    consciousness: "Unresponsive",
    breathing: "Abnormal",
    bleeding: "Present",
    heartRate: 110,
    oxygenSaturation: 94,
    respiratoryRate: 24,
    systolicBP: 100,
    diastolicBP: 70,
    observedInjuries: "Simulated road accident",
    knownAllergies: "Unknown",
    knownMedicalHistory: "Unknown",
    interventionsPerformed: "",
    clinicalPriority: "Critical",
  }
);

test("Initial ambulance available", () => {
  assert.equal(
    getAmbulance().status,
    "Available"
  );
});

test("Assessment before assignment rejected", () => {
  assert.throws(() =>
    submitPatientAssessment(requestId, assessment)
  );
});

test("Emergency accepted", () => {
  acceptEmergency(requestId);

  assert.equal(
    getActiveEmergency().status,
    S.ACCEPTED
  );
});

test("Ambulance marked busy", () => {
  assert.equal(
    getAmbulance().status,
    "Busy"
  );
});

test("Assessment before arrival rejected", () => {
  assert.throws(() =>
    submitPatientAssessment(requestId, assessment)
  );
});

test("Journey started", () => {
  updateEmergencyStatus(
    requestId,
    S.EN_ROUTE
  );

  assert.equal(
    getActiveEmergency().status,
    S.EN_ROUTE
  );
});

test("Scene arrival recorded", () => {
  updateEmergencyStatus(
    requestId,
    S.ARRIVED_AT_SCENE
  );

  assert.equal(
    getActiveEmergency().status,
    S.ARRIVED_AT_SCENE
  );
});

test("Wrong incident assessment rejected", () => {
  assert.throws(() =>
    submitPatientAssessment(
      requestId,
      {
        ...assessment,
        incidentId: "INVALID-INCIDENT",
      }
    )
  );
});

test("Direct assessment status bypass rejected", () => {
  assert.throws(() =>
    updateEmergencyStatus(
      requestId,
      S.PATIENT_ASSESSED
    )
  );
});

test("Patient assessment submitted", () => {
  submitPatientAssessment(
    requestId,
    assessment
  );

  assert.ok(
    getActiveEmergency().assessment
  );
});

test("Status changed to Patient Assessed", () => {
  assert.equal(
    getActiveEmergency().status,
    S.PATIENT_ASSESSED
  );
});

test("Unknown patient supported", () => {
  assert.equal(
    getActiveEmergency().assessment.patientName,
    "Unknown Patient"
  );
});

test("Unresponsive patient supported", () => {
  assert.equal(
    getActiveEmergency().assessment.consciousness,
    "Unresponsive"
  );
});

test("Vital signs preserved", () => {
  assert.equal(
    getActiveEmergency().assessment.vitals.heartRate,
    110
  );

  assert.equal(
    getActiveEmergency().assessment.vitals.oxygenSaturation,
    94
  );
});

test("Clinical priority preserved", () => {
  assert.equal(
    getActiveEmergency().assessment.clinicalPriority,
    "Critical"
  );
});

test("Assessment linked to timeline", () => {
  const timeline =
    getEmergencyTimeline(requestId);

  assert.ok(
    timeline.some(
      event =>
        event.status === S.PATIENT_ASSESSED &&
        event.assessmentId === assessment.id
    )
  );
});

test("Duplicate assessment rejected", () => {
  assert.throws(() =>
    submitPatientAssessment(
      requestId,
      assessment
    )
  );
});

test("Hospital confirmation cannot be bypassed", () => {
  assert.throws(() =>
    updateEmergencyStatus(
      requestId,
      S.TRANSPORTING
    )
  );
});

test("Returned assessment cannot mutate service state", () => {
  const active = getActiveEmergency();

  active.assessment.patientName = "Modified";

  assert.equal(
    getActiveEmergency().assessment.patientName,
    "Unknown Patient"
  );
});

test("Demo reset works", () => {
  resetOperationsDemo();

  assert.equal(
    getActiveEmergency(),
    null
  );

  assert.equal(
    getAmbulance().status,
    "Available"
  );
});

console.log("\n==============================");
console.log(`${passed} PASSED | ${failed} FAILED`);
console.log("==============================");

if (failed > 0) {
  process.exitCode = 1;
}
