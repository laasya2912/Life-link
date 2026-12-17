
import { useState } from "react";

import {
  Hospital,
  Send,
  RefreshCw,
  Clock,
  AlertTriangle,
} from "lucide-react";

import {
  getRegisteredHospital,
} from "../services/hospitalRegistryService.js";

import {
  createHospitalCoordinationRequest,
} from "../services/hospitalCoordinationService.js";

import useHospitalCoordination
  from "../hooks/useHospitalCoordination.js";

export default function HospitalCoordinationRequest({
  emergency,
}) {
  const requests = useHospitalCoordination();

  const [hospital, setHospital] =
    useState(getRegisteredHospital);

  const [requestedBy, setRequestedBy] =
    useState("");

  const [notes, setNotes] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  if (!emergency?.assessment) {
    return null;
  }

  const incidentRequests = requests.filter(
    request =>
      request.incidentId === emergency.incidentId
  );

  const activeRequest = incidentRequests.find(
    request =>
      ["Pending", "Accepted"].includes(
        request.status
      )
  );

  function refreshHospital() {
    setHospital(getRegisteredHospital());
    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    try {
      if (!hospital) {
        throw new Error(
          "Register a demo hospital first."
        );
      }

      createHospitalCoordinationRequest(
        emergency,
        {
          hospitalId: hospital.id,
          requestedBy,
          notes,
        }
      );

      setMessage(
        "Coordination request created in local simulation."
      );

      setError("");

    } catch (err) {
      setError(err.message);
      setMessage("");
    }
  }

  return (
    <section className="eo-coordination">

      <div className="eo-discovery-header">

        <div>
          <h2>
            <Hospital size={24} />
            Hospital Coordination
          </h2>

          <p>
            Prepare the receiving hospital
            for patient arrival.
          </p>
        </div>

        <span className="eo-demo-badge">
          Simulation
        </span>

      </div>

      <div className="eo-hospital-warning">

        <AlertTriangle size={20} />

        Local demonstration only.
        No actual hospital is contacted.
        Do not enter real patient information.

      </div>

      {message && (
        <div
          className="eo-message success"
          role="status"
        >
          {message}
        </div>
      )}

      {error && (
        <div
          className="eo-message error"
          role="alert"
        >
          {error}
        </div>
      )}

      {activeRequest ? (

        <div className="eo-coordination-card">

          <h3>
            <Clock size={20} />
            Hospital Request Status
          </h3>

          <div className="eo-registration-details">

            <div>
              <span>Hospital</span>
              <strong>
                {activeRequest.hospitalName}
              </strong>
            </div>

            <div>
              <span>Status</span>
              <strong>
                {activeRequest.status}
              </strong>
            </div>

            <div>
              <span>Requested At</span>
              <strong>
                {new Date(
                  activeRequest.requestedAt
                ).toLocaleString()}
              </strong>
            </div>

            <div>
              <span>Clinical Priority</span>
              <strong>
                {activeRequest.clinicalPriority}
              </strong>
            </div>

          </div>

          <p className="eo-discovery-note">
            {activeRequest.status === "Pending"
              ? "Awaiting simulated hospital staff response."
              : "Hospital response recorded."}
          </p>

        </div>

      ) : (

        <form onSubmit={handleSubmit}>

          <button
            type="button"
            className="eo-button secondary"
            onClick={refreshHospital}
          >
            <RefreshCw size={17} />
            Refresh Registered Hospital
          </button>

          {hospital ? (

            <div className="eo-coordination-card">

              <h3>{hospital.name}</h3>

              <p>{hospital.address}</p>

              <p>
                Reported availability: {
                  hospital.availability === true
                    ? "Available"
                    : hospital.availability === false
                      ? "Unavailable"
                      : "Unknown"
                }
              </p>

              <p>
                Emergency beds: {
                  hospital.availableEmergencyBeds
                    ?? "Unknown"
                }
              </p>

              <p>
                ICU beds: {
                  hospital.availableICUBeds
                    ?? "Unknown"
                }
              </p>

              <small>
                Verification pending.
                Not a clinically verified match.
              </small>

            </div>

          ) : (

            <div className="eo-hospital-warning">
              Register a demo hospital using
              the Hospital Operations tab,
              update its resources, and refresh here.
            </div>

          )}

          <div className="eo-assessment-grid">

            <label>
              Requesting Operator

              <input
                value={requestedBy}
                onChange={event =>
                  setRequestedBy(event.target.value)
                }
                placeholder="Demo Paramedic"
                required
              />

            </label>

            <label>
              Coordination Notes

              <textarea
                value={notes}
                onChange={event =>
                  setNotes(event.target.value)
                }
                placeholder="Optional synthetic notes"
                rows={3}
              />

            </label>

          </div>

          <button
            type="submit"
            className="eo-button primary"
            disabled={
              !hospital ||
              hospital.availability !== true ||
              emergency.status !== "Patient Assessed"
            }
          >
            <Send size={18} />
            Send Demo Hospital Request
          </button>

        </form>

      )}

    </section>
  );
}
