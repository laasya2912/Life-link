
import { useState } from "react";

import {
  Hospital,
  Search,
  CheckCircle,
  AlertTriangle,
  Clock,
} from "lucide-react";

import {
  HOSPITAL_CAPABILITIES,
  createClinicalRequirements,
  rankClinicalHospitals,
} from "../logic/clinicalHospitalMatcher.js";

import {
  getDemoClinicalHospitals,
} from "../data/clinicalHospitals.js";

export default function ClinicalHospitalMatching({
  emergency,
}) {
  const [capabilities, setCapabilities] =
    useState([]);

  const [requiresICU, setRequiresICU] =
    useState(false);

  const [operator, setOperator] =
    useState("");

  const [notes, setNotes] =
    useState("");

  const [result, setResult] =
    useState(null);

  const [error, setError] =
    useState("");

  if (!emergency?.assessment) {
    return null;
  }

  function invalidateResult() {
    setResult(null);
    setError("");
  }

  function toggleCapability(capability) {
    setCapabilities(previous =>
      previous.includes(capability)
        ? previous.filter(
            item => item !== capability
          )
        : [...previous, capability]
    );

    invalidateResult();
  }

  function findHospitals(event) {
    event.preventDefault();

    try {
      if (emergency.isSimulation !== true) {
        throw new Error(
          "Real hospital coordination is not enabled."
        );
      }

      const requirements =
        createClinicalRequirements({
          requiredCapabilities: capabilities,
          requiresICU,
          selectedBy: operator,
          notes,
        });

      const hospitals =
        getDemoClinicalHospitals();

      const matches = rankClinicalHospitals(
        hospitals,
        requirements,
        {
          allowSimulation: true,
        }
      );

      setResult(matches);
      setError("");

    } catch (err) {
      setResult(null);
      setError(err.message);
    }
  }

  return (
    <section className="eo-clinical-matching">

      <div className="eo-discovery-header">

        <div>
          <h2>
            <Hospital size={25} />
            Clinical Hospital Matching
          </h2>

          <p>
            Identify suitable hospital
            coordination candidates.
          </p>
        </div>

        <span className="eo-demo-badge">
          Simulation
        </span>

      </div>

      <div className="eo-hospital-warning">
        <AlertTriangle size={20} />

        Hospital records and travel times
        below are fictional test data.
        No hospital is automatically assigned.
      </div>

      <div className="eo-registration-details">

        <div>
          <span>Incident</span>
          <strong>{emergency.incidentId}</strong>
        </div>

        <div>
          <span>Recorded Clinical Priority</span>

          <strong>
            {emergency.assessment.clinicalPriority}
          </strong>
        </div>

      </div>

      {error && (
        <div
          className="eo-message error"
          role="alert"
        >
          {error}
        </div>
      )}

      <form onSubmit={findHospitals}>

        <h3>Required Hospital Capabilities</h3>

        <p className="eo-discovery-note">
          Requirements must be selected by
          qualified medical personnel.
          The application does not infer
          treatment requirements.
        </p>

        <div className="eo-capability-grid">

          {HOSPITAL_CAPABILITIES.map(capability => (

            <label
              className="eo-capability-option"
              key={capability}
            >

              <input
                type="checkbox"
                checked={
                  capability === "Emergency Department" ||
                  capabilities.includes(capability)
                }
                disabled={
                  capability === "Emergency Department"
                }
                onChange={() =>
                  toggleCapability(capability)
                }
              />

              <span>{capability}</span>

            </label>

          ))}

        </div>

        <label className="eo-capability-option">

          <input
            type="checkbox"
            checked={requiresICU}
            onChange={event => {
              setRequiresICU(event.target.checked);
              invalidateResult();
            }}
          />

          Confirmed ICU bed required

        </label>

        <div className="eo-assessment-grid">

          <label>
            Operator Name

            <input
              value={operator}
              onChange={event => {
                setOperator(event.target.value);
                invalidateResult();
              }}
              placeholder="Demo Paramedic"
              required
            />
          </label>

          <label>
            Additional Requirements

            <textarea
              value={notes}
              onChange={event => {
                setNotes(event.target.value);
                invalidateResult();
              }}
              placeholder="Optional coordination notes"
              rows={3}
            />
          </label>

        </div>

        <button
          type="submit"
          className="eo-button primary"
        >
          <Search size={18} />
          Find Suitable Hospitals
        </button>

      </form>

      {result && (

        <div className="eo-matching-results">

          <h3>Hospital Matching Results</h3>

          <div className="eo-registration-details">

            <div>
              <span>Eligible Hospitals</span>
              <strong>{result.eligible.length}</strong>
            </div>

            <div>
              <span>Excluded Hospitals</span>
              <strong>{result.excluded.length}</strong>
            </div>

          </div>

          {result.recommended ? (

            <div className="eo-matching-recommended">

              <CheckCircle size={23} />

              <div>

                <strong>
                  First Coordination Candidate
                </strong>

                <h3>
                  {result.recommended.name}
                </h3>

                <p>
                  Simulated road ETA: {
                    result.recommended
                      .estimatedTravelMinutes
                  } minutes
                </p>

                <p>
                  Hospital acceptance still required.
                </p>

              </div>

            </div>

          ) : (

            <div className="eo-hospital-warning">
              No eligible hospital with a known
              travel estimate. Manual coordination
              required.
            </div>

          )}

          {result.eligible.map(hospital => (

            <article
              className="eo-matching-hospital"
              key={hospital.id}
            >

              <div className="eo-discovery-header">

                <h3>{hospital.name}</h3>

                <span className="eo-demo-badge">
                  Eligible — Demo
                </span>

              </div>

              <p>
                <Clock size={16} />
                {" "}
                Simulated ETA: {
                  hospital.estimatedTravelMinutes
                    ?? "Unknown"
                } {
                  hospital.estimatedTravelMinutes
                    !== null ? "min" : ""
                }
              </p>

              <p>
                ICU beds (simulated): {
                  hospital.availableICUBeds
                }
              </p>

              <div className="eo-capability-tags">

                {hospital.capabilities.map(
                  capability => (
                    <span key={capability}>
                      {capability}
                    </span>
                  )
                )}

              </div>

              <p className="eo-discovery-note">
                Awaiting hospital acceptance.
              </p>

            </article>

          ))}

          <h3>Excluded Hospitals</h3>

          {result.excluded.length === 0 && (
            <p>No hospitals excluded.</p>
          )}

          {result.excluded.map(hospital => (

            <article
              className="eo-matching-hospital excluded"
              key={hospital.id}
            >

              <h3>{hospital.name}</h3>

              <ul>
                {hospital.reasons.map(reason => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>

            </article>

          ))}

        </div>

      )}

    </section>
  );
}
