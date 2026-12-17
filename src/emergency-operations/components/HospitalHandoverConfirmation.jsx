
import { useState, useEffect } from "react";

import {
  ClipboardCheck,
  CheckCircle,
  Clock,
  ShieldCheck,
} from "lucide-react";

import {
  getEmergencyRequests,
  confirmPatientHandover,
} from "../services/operationsService.js";

export default function HospitalHandoverConfirmation({
  request,
  hospital,
}) {
  const [emergency, setEmergency] = useState(null);

  const [receivedBy, setReceivedBy] =
    useState(hospital?.staffName || "");

  const [department, setDepartment] =
    useState("Emergency Department");

  const [notes, setNotes] = useState("");

  const [acknowledged, setAcknowledged] =
    useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    function refresh() {
      const current = getEmergencyRequests().find(
        item =>
          item.id === request.emergencyRequestId &&
          item.incidentId === request.incidentId
      );

      setEmergency(current || null);
    }

    refresh();

    const timer = setInterval(refresh, 1000);

    return () => clearInterval(timer);

  }, [
    request.emergencyRequestId,
    request.incidentId,
  ]);

  if (
    request.status !== "Accepted" ||
    !emergency ||
    emergency.confirmedHospital?.id !== hospital?.id ||
    emergency.confirmedHospital?.coordinationRequestId
      !== request.id
  ) {
    return null;
  }

  function handleSubmit(event) {
    event.preventDefault();

    try {
      const updated = confirmPatientHandover(
        emergency.id,
        {
          receivedBy,
          department,
          notes,
          patientReceived: acknowledged,
        }
      );

      setEmergency(updated);
      setError("");

    } catch (err) {
      setError(err.message);
    }
  }

  const confirmation =
    emergency.handoverConfirmation;

  if (confirmation) {
    return (
      <section className="eo-handover-confirmation completed">

        <h3>
          <CheckCircle size={24} />
          Patient Handover Confirmed
        </h3>

        <div className="eo-registration-details">

          <div>
            <span>Receiving Staff</span>
            <strong>{confirmation.receivedBy}</strong>
          </div>

          <div>
            <span>Department</span>
            <strong>{confirmation.department}</strong>
          </div>

          <div>
            <span>Received At</span>

            <strong>
              {new Date(
                confirmation.receivedAt
              ).toLocaleString()}
            </strong>
          </div>

          <div>
            <span>Handover ID</span>
            <strong>{confirmation.id}</strong>
          </div>

        </div>

        {confirmation.notes && (
          <p>Notes: {confirmation.notes}</p>
        )}

        <small>
          Simulated patient receipt.
          Not an officially verified clinical record.
        </small>

      </section>
    );
  }

  if (emergency.status !== "Arrived at Hospital") {
    return (
      <div className="eo-handover-confirmation">

        <h3>
          <Clock size={20} />
          Awaiting Ambulance Arrival
        </h3>

        <p>
          Current status: {emergency.status}
        </p>

        <small>
          Handover becomes available after
          ambulance arrival is recorded.
        </small>

      </div>
    );
  }

  return (
    <section className="eo-handover-confirmation">

      <h3>
        <ClipboardCheck size={24} />
        Patient Handover Confirmation
      </h3>

      <div className="eo-hospital-warning">
        <ShieldCheck size={20} />

        Simulation only. Confirm receipt only
        after reviewing the synthetic patient report.
      </div>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        <div className="eo-assessment-grid">

          <label>
            Receiving Staff

            <input
              value={receivedBy}
              onChange={event =>
                setReceivedBy(event.target.value)
              }
              required
            />
          </label>

          <label>
            Receiving Department

            <select
              value={department}
              onChange={event =>
                setDepartment(event.target.value)
              }
              required
            >
              <option>Emergency Department</option>
              <option>Trauma Unit</option>
              <option>ICU</option>
              <option>Other</option>
            </select>
          </label>

          <label>
            Handover Notes

            <textarea
              rows={3}
              value={notes}
              onChange={event =>
                setNotes(event.target.value)
              }
              placeholder="Synthetic handover notes"
            />
          </label>

        </div>

        <label className="eo-capability-option">

          <input
            type="checkbox"
            checked={acknowledged}
            onChange={event =>
              setAcknowledged(event.target.checked)
            }
            required
          />

          I acknowledge receipt of the simulated patient.

        </label>

        <button
          type="submit"
          className="eo-response-accept"
          disabled={!acknowledged}
        >
          <CheckCircle size={18} />
          Confirm Patient Handover
        </button>

      </form>

    </section>
  );
}
