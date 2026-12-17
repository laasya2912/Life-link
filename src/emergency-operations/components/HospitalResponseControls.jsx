
import { useState } from "react";

import {
  CheckCircle,
  XCircle,
  ShieldCheck,
} from "lucide-react";

import {
  respondToHospitalRequest,
} from "../services/hospitalCoordinationService.js";

export default function HospitalResponseControls({
  request,
  hospital,
}) {
  const [staffName, setStaffName] =
    useState(hospital?.staffName || "");

  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  function respond(decision) {
    setError("");

    try {
      respondToHospitalRequest(request.id, {
        decision,
        respondedBy: staffName,
        notes,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  if (request.status !== "Pending") {
    return (
      <div className="eo-response-result">
        <strong>
          Hospital Decision: {request.status}
        </strong>

        <p>
          Responded by: {request.respondedBy || "Unknown"}
        </p>

        <p>
          Response time: {
            request.respondedAt
              ? new Date(
                  request.respondedAt
                ).toLocaleString()
              : "Not recorded"
          }
        </p>

        {request.responseNotes && (
          <p>Notes: {request.responseNotes}</p>
        )}

        <small>Simulated hospital decision.</small>
      </div>
    );
  }

  return (
    <section className="eo-response-controls">

      <h3>
        <ShieldCheck size={21} />
        Hospital Staff Decision
      </h3>

      <div className="eo-hospital-warning">
        Review the patient report and hospital
        resources before responding.
        This is a simulated decision only.
      </div>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      <div className="eo-assessment-grid">

        <label>
          Responding Staff

          <input
            value={staffName}
            onChange={event =>
              setStaffName(event.target.value)
            }
            placeholder="Demo Hospital Staff"
          />
        </label>

        <label>
          Response Notes

          <textarea
            rows={3}
            value={notes}
            onChange={event =>
              setNotes(event.target.value)
            }
            placeholder="Rejection reason or acceptance notes"
          />
        </label>

      </div>

      <div className="eo-response-actions">

        <button
          type="button"
          className="eo-response-accept"
          onClick={() => respond("Accepted")}
        >
          <CheckCircle size={18} />
          Accept Patient
        </button>

        <button
          type="button"
          className="eo-response-reject"
          onClick={() => respond("Rejected")}
        >
          <XCircle size={18} />
          Reject Request
        </button>

      </div>

    </section>
  );
}
