
import { useState } from "react";

import {
  Hospital,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";

import useHospitalCoordination
  from "../hooks/useHospitalCoordination.js";

import {
  confirmHospitalForEmergency,
} from "../services/operationsService.js";

export default function HospitalConfirmation({
  emergency,
  onConfirmed,
}) {
  const requests = useHospitalCoordination();
  const [error, setError] = useState("");

  if (!emergency?.assessment) return null;

  const matching = requests.filter(
    request =>
      request.incidentId === emergency.incidentId &&
      request.emergencyRequestId === emergency.id
  );

  const accepted = matching.find(
    request => request.status === "Accepted"
  );

  const latest = matching.at(-1);

  function confirm() {
    try {
      confirmHospitalForEmergency(emergency.id);
      setError("");
      onConfirmed();
    } catch (err) {
      setError(err.message);
    }
  }

  if (emergency.confirmedHospital) {
    return (
      <section className="eo-response-result">

        <CheckCircle size={24} />

        <h3>Hospital Confirmed</h3>

        <strong>
          {emergency.confirmedHospital.name}
        </strong>

        <p>
          Confirmed by: {
            emergency.confirmedHospital.confirmedBy
          }
        </p>

        <small>
          Simulated confirmation only.
        </small>

      </section>
    );
  }

  if (!latest) return null;

  return (
    <section className="eo-coordination">

      <h2>
        <Hospital size={24} />
        Hospital Response
      </h2>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      {accepted ? (

        <div className="eo-response-result">

          <CheckCircle size={24} />

          <h3>Patient Request Accepted</h3>

          <strong>{accepted.hospitalName}</strong>

          <p>
            Responded by: {accepted.respondedBy}
          </p>

          <p>
            Notes: {
              accepted.responseNotes || "None"
            }
          </p>

          <button
            type="button"
            className="eo-response-accept"
            onClick={confirm}
            disabled={
              emergency.status !== "Patient Assessed"
            }
          >
            Confirm Destination
          </button>

        </div>

      ) : latest.status === "Rejected" ? (

        <div className="eo-hospital-warning">

          <AlertTriangle size={24} />

          <div>
            <strong>Hospital Request Rejected</strong>

            <p>{latest.hospitalName}</p>

            <p>Reason: {latest.responseNotes}</p>

            <p>
              Alternative hospital coordination required.
            </p>
          </div>

        </div>

      ) : (

        <p>Awaiting hospital staff response.</p>

      )}

    </section>
  );
}
