
import { useState } from "react";

import {
  HeartPulse,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";

import {
  CONSCIOUSNESS_LEVELS,
  BREATHING_STATUS,
  BLEEDING_STATUS,
  CLINICAL_PRIORITIES,
  createPatientAssessment,
  getAssessmentCompleteness,
} from "../logic/patientAssessment.js";

const initialForm = {
  patientName: "",
  approximateAge: "",
  assessorName: "",
  consciousness: "Not Assessed",
  breathing: "Not Assessed",
  bleeding: "Not Assessed",
  heartRate: "",
  oxygenSaturation: "",
  respiratoryRate: "",
  systolicBP: "",
  diastolicBP: "",
  observedInjuries: "",
  knownAllergies: "",
  knownMedicalHistory: "",
  interventionsPerformed: "",
  clinicalPriority: "Not Assigned",
};

const vitalFields = [
  ["heartRate", "Heart Rate (bpm)"],
  ["oxygenSaturation", "SpO₂ (%)"],
  ["respiratoryRate", "Respiratory Rate (/min)"],
  ["systolicBP", "Systolic BP (mmHg)"],
  ["diastolicBP", "Diastolic BP (mmHg)"],
];

const observationFields = [
  [
    "consciousness",
    "Consciousness",
    CONSCIOUSNESS_LEVELS,
  ],
  [
    "breathing",
    "Breathing",
    BREATHING_STATUS,
  ],
  [
    "bleeding",
    "Bleeding",
    BLEEDING_STATUS,
  ],
];

const notesFields = [
  ["observedInjuries", "Observed Injuries"],
  ["knownAllergies", "Known Allergies"],
  ["knownMedicalHistory", "Known Medical History"],
  [
    "interventionsPerformed",
    "Interventions Already Performed",
  ],
];

export default function PatientAssessment({
  emergency,
  onSubmit,
}) {
  const [form, setForm] = useState({
    ...initialForm,
    patientName:
      emergency.patientName === "Unknown Patient"
        ? ""
        : emergency.patientName || "",
  });

  const [error, setError] = useState("");
  const [assessment, setAssessment] = useState(
    emergency.assessment || null
  );

  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    try {
      setError("");
      setSubmitting(true);

      const result = createPatientAssessment(
        emergency.incidentId,
        form
      );

      await onSubmit(result);

      setAssessment(result);

    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (assessment) {
    const completeness =
      getAssessmentCompleteness(assessment);

    return (
      <section className="eo-assessment">

        <h2>
          <ShieldCheck size={24} />
          Patient Assessment Recorded
        </h2>

        <div className="eo-registration-details">
          <div>
            <span>Patient</span>
            <strong>{assessment.patientName}</strong>
          </div>

          <div>
            <span>Consciousness</span>
            <strong>{assessment.consciousness}</strong>
          </div>

          <div>
            <span>Breathing</span>
            <strong>{assessment.breathing}</strong>
          </div>

          <div>
            <span>Bleeding</span>
            <strong>{assessment.bleeding}</strong>
          </div>

          <div>
            <span>Clinical Priority</span>
            <strong>{assessment.clinicalPriority}</strong>
          </div>

          <div>
            <span>Recorded Vitals</span>
            <strong>
              {completeness.recordedVitals}/
              {completeness.totalVitals}
            </strong>
          </div>
        </div>

        <p>
          Recorded by: {assessment.assessorName}
        </p>

        <p>
          Assessment time: {
            new Date(
              assessment.assessedAt
            ).toLocaleString()
          }
        </p>

        <div className="eo-hospital-warning">
          Prototype assessment.
          Clinical verification is pending.
        </div>

      </section>
    );
  }

  return (
    <section className="eo-assessment">

      <div className="eo-discovery-header">
        <div>
          <h2>
            <HeartPulse size={25} />
            Patient Assessment
          </h2>

          <p>
            Incident: {emergency.incidentId}
          </p>
        </div>

        <span className="eo-demo-badge">
          Prototype
        </span>
      </div>

      <div className="eo-hospital-warning">
        Enter test observations only.
        Do not delay emergency care to complete
        this form. Unknown observations and
        unavailable vital signs may remain unrecorded.
      </div>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        <h3>1. Patient Identification</h3>

        <div className="eo-assessment-grid">

          <label>
            Patient Name (if known)

            <input
              name="patientName"
              value={form.patientName}
              onChange={handleChange}
              placeholder="Unknown Patient"
            />
          </label>

          <label>
            Approximate Age

            <input
              type="number"
              min="0"
              max="130"
              name="approximateAge"
              value={form.approximateAge}
              onChange={handleChange}
              placeholder="Unknown"
            />
          </label>

          <label>
            Assessor Name

            <input
              name="assessorName"
              value={form.assessorName}
              onChange={handleChange}
              placeholder="Test Paramedic"
              required
            />
          </label>

        </div>

        <h3>2. Patient Observations</h3>

        <div className="eo-assessment-grid">

          {observationFields.map(
            ([name, label, options]) => (
              <label key={name}>
                {label}

                <select
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                >
                  {options.map(option => (
                    <option key={option}>
                      {option}
                    </option>
                  ))}
                </select>

              </label>
            )
          )}

        </div>

        <h3>3. Vital Signs</h3>

        <p className="eo-discovery-note">
          Record only measured values.
          Leave unavailable readings blank.
        </p>

        <div className="eo-assessment-grid">

          {vitalFields.map(([name, label]) => (
            <label key={name}>
              {label}

              <input
                type="number"
                step="any"
                min="0"
                name={name}
                value={form[name]}
                onChange={handleChange}
                placeholder="Not recorded"
              />
            </label>
          ))}

        </div>

        <h3>4. Clinical Notes</h3>

        <div className="eo-assessment-grid">

          {notesFields.map(([name, label]) => (
            <label key={name}>
              {label}

              <textarea
                name={name}
                value={form[name]}
                onChange={handleChange}
                rows={3}
                placeholder="Enter observations if known"
              />
            </label>
          ))}

        </div>

        <h3>5. Clinical Priority</h3>

        <div className="eo-assessment-grid">

          <label>
            Operator-entered Priority

            <select
              name="clinicalPriority"
              value={form.clinicalPriority}
              onChange={handleChange}
            >
              {CLINICAL_PRIORITIES.map(priority => (
                <option key={priority}>
                  {priority}
                </option>
              ))}
            </select>

          </label>

        </div>

        <p className="eo-discovery-note">
          Clinical priority is entered by the operator.
          This application does not diagnose the patient
          or automatically prescribe treatment.
        </p>

        <button
          className="eo-button primary"
          type="submit"
          disabled={submitting}
        >
          <ClipboardList size={18} />

          {submitting
            ? "Submitting..."
            : "Submit Patient Assessment"}
        </button>

      </form>

    </section>
  );
}
