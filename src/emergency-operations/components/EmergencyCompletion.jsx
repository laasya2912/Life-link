
import { useState } from "react";

import {
  CheckCircle,
  ClipboardCheck,
  Ambulance,
} from "lucide-react";

import {
  completeEmergency,
} from "../services/operationsService.js";

export default function EmergencyCompletion({
  emergency,
  onCompleted,
}) {
  const [completedBy, setCompletedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  if (
    emergency?.status !== "Handed Over" ||
    !emergency.handoverConfirmation
  ) {
    return null;
  }

  function handleSubmit(event) {
    event.preventDefault();

    try {
      const result = completeEmergency(
        emergency.id,
        {
          completedBy,
          notes,
          confirmCompletion: confirmed,
        }
      );

      setError("");
      onCompleted?.(result);

    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="eo-completion">

      <h2>
        <ClipboardCheck size={24} />
        Complete Emergency Response
      </h2>

      <div className="eo-completion-success">

        <CheckCircle size={25} />

        <div>
          <strong>Patient Handover Recorded</strong>

          <p>
            Received by: {
              emergency.handoverConfirmation.receivedBy
            }
          </p>

          <p>
            Hospital: {
              emergency.confirmedHospital?.name
            }
          </p>
        </div>

      </div>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        <div className="eo-assessment-grid">

          <label>
            Completing Staff

            <input
              value={completedBy}
              onChange={event =>
                setCompletedBy(event.target.value)
              }
              placeholder="Demo staff name"
              required
            />
          </label>

          <label>
            Final Response Notes

            <textarea
              rows={3}
              value={notes}
              onChange={event =>
                setNotes(event.target.value)
              }
              placeholder="Optional simulated response notes"
            />
          </label>

        </div>

        <label className="eo-capability-option">

          <input
            type="checkbox"
            checked={confirmed}
            onChange={event =>
              setConfirmed(event.target.checked)
            }
            required
          />

          I confirm the simulated emergency
          response is complete and the ambulance
          is ready for another assignment.

        </label>

        <button
          type="submit"
          className="eo-response-accept"
          disabled={!confirmed || !completedBy.trim()}
        >
          <Ambulance size={20} />
          Complete Emergency & Release Ambulance
        </button>

      </form>

      <small>
        Simulation only. Real ambulance availability
        requires operational readiness confirmation.
      </small>

    </section>
  );
}
