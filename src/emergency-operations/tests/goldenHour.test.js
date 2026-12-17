
import assert from "node:assert/strict";

import {
  calculateGoldenHour,
  formatElapsedTime,
} from "../logic/goldenHour.js";

let passed = 0;
let failed = 0;

function test(name, callback) {
  try {
    callback();
    passed++;
    console.log("PASS:", name);
  } catch (error) {
    failed++;
    console.log("FAIL:", name);
    console.log(error.message);
  }
}

const start = Date.parse(
  "2026-12-17T10:00:00Z"
);

const at = minutes =>
  new Date(
    start + minutes * 60000
  ).toISOString();

const emergency = {
  incidentId: "TEST-INCIDENT",
  createdAt: at(0),
  detectedAt: at(0),
  isSimulation: true,
  status: "Patient Assessed",

  timeline: [
    { status: "Accepted", timestamp: at(2) },
    { status: "En Route", timestamp: at(3) },
    { status: "Arrived at Scene", timestamp: at(12) },
    { status: "Patient Assessed", timestamp: at(17) },
  ],
};

const result = calculateGoldenHour(
  emergency,
  start + 20 * 60000
);

test("Valid incident accepted", () => {
  assert.equal(result.available, true);
});

test("Elapsed time calculated", () => {
  assert.equal(result.elapsedSeconds, 1200);
});

test("Reference remaining calculated", () => {
  assert.equal(result.remainingSeconds, 2400);
});

test("Acceptance delay calculated", () => {
  assert.equal(result.durations.acceptanceDelay, 120);
});

test("Mobilization delay calculated", () => {
  assert.equal(result.durations.mobilizationDelay, 60);
});

test("Scene travel time calculated", () => {
  assert.equal(result.durations.sceneTravelTime, 540);
});

test("Assessment time calculated", () => {
  assert.equal(result.durations.assessmentTime, 300);
});

test("Missing hospital time stays unknown", () => {
  assert.equal(
    result.durations.hospitalCoordinationTime,
    null
  );
});

test("Missing handover time stays unknown", () => {
  assert.equal(
    result.durations.totalResponseTime,
    null
  );
});

test("Simulation preserved", () => {
  assert.equal(result.isSimulation, true);
});

test("Time formatting works", () => {
  assert.equal(
    formatElapsedTime(3661),
    "01:01:01"
  );
});

test("Invalid timestamp handled", () => {
  const invalid = calculateGoldenHour(
    {
      ...emergency,
      detectedAt: null,
      createdAt: "invalid",
    },
    start
  );

  assert.equal(invalid.available, false);
});

test("Future incident rejected", () => {
  const invalid = calculateGoldenHour(
    emergency,
    start - 1000
  );

  assert.equal(invalid.available, false);
});

test("60-minute reference handled", () => {
  const exceeded = calculateGoldenHour(
    emergency,
    start + 70 * 60000
  );

  assert.equal(exceeded.referenceExceeded, true);
  assert.equal(exceeded.remainingSeconds, 0);
  assert.equal(exceeded.referenceProgress, 100);
});

test("Timer stops at hospital handover", () => {
  const completed = calculateGoldenHour(
    {
      ...emergency,
      status: "Handed Over",
      timeline: [
        ...emergency.timeline,
        {
          status: "Handed Over",
          timestamp: at(40),
        },
      ],
    },
    start + 90 * 60000
  );

  assert.equal(completed.elapsedSeconds, 2400);
  assert.equal(completed.trackingStopped, true);
  assert.equal(completed.handoverRecorded, true);
});

test("Record creation fallback labelled", () => {
  const fallback = calculateGoldenHour(
    {
      ...emergency,
      detectedAt: null,
    },
    start + 60000
  );

  assert.equal(
    fallback.timeSource,
    "Incident record creation"
  );
});

console.log(`\n${passed} PASSED | ${failed} FAILED`);

if (failed) process.exitCode = 1;
