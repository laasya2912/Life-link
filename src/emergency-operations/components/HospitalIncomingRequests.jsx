import HospitalHandoverConfirmation from "./HospitalHandoverConfirmation.jsx";

import {
  Bell,
  Ambulance,
  Clock,
  FileText,
  Inbox,
} from "lucide-react";

import useHospitalCoordination
  from "../hooks/useHospitalCoordination.js";

import HospitalResponseControls
  from "./HospitalResponseControls.jsx";

import {
  formatHandoverReport,
} from "../logic/handoverReport.js";

export default function HospitalIncomingRequests({
  hospital,
}) {
  const requests = useHospitalCoordination();

  if (!hospital) return null;

  const hospitalRequests = requests.filter(
    request => request.hospitalId === hospital.id
  );

  const pending = hospitalRequests.filter(
    request => request.status === "Pending"
  );

  const accepted = hospitalRequests.filter(
    request => request.status === "Accepted"
  );

  const rejected = hospitalRequests.filter(
    request => request.status === "Rejected"
  );

  return (
    <section className="eo-coordination">

      <div className="eo-discovery-header">
        <div>
          <h2>
            <Bell size={24} />
            Incoming Emergency Requests
          </h2>

          <p>Review and respond to patient requests.</p>
        </div>

        <span className="eo-demo-badge">
          Simulation
        </span>
      </div>

      <div className="eo-hospital-stat-grid">

        <div className="eo-hospital-stat">
          <span>Pending Requests</span>
          <strong>{pending.length}</strong>
        </div>

        <div className="eo-hospital-stat">
          <span>Accepted Requests</span>
          <strong>{accepted.length}</strong>
        </div>

        <div className="eo-hospital-stat">
          <span>Rejected Requests</span>
          <strong>{rejected.length}</strong>
        </div>

      </div>

      {hospitalRequests.length === 0 ? (

        <div className="eo-hospital-empty">
          <Inbox size={32} />
          <strong>No incoming requests</strong>
          <p>Awaiting simulated ambulance requests.</p>
        </div>

      ) : (

        [...hospitalRequests].reverse().map(request => (

          <article
            key={request.id}
            className="eo-coordination-card"
          >

            <div className="eo-discovery-header">

              <h3>
                <Ambulance size={22} />
                {request.emergencyType}
              </h3>

              <span
                className={
                  `eo-response-status ${request.status.toLowerCase()}`
                }
              >
                {request.status}
              </span>

            </div>

            <div className="eo-registration-details">

              <div>
                <span>Incident ID</span>
                <strong>{request.incidentId}</strong>
              </div>

              <div>
                <span>Ambulance</span>
                <strong>{request.ambulanceId}</strong>
              </div>

              <div>
                <span>Clinical Priority</span>
                <strong>{request.clinicalPriority}</strong>
              </div>

              <div>
                <span>Requested By</span>
                <strong>{request.requestedBy}</strong>
              </div>

              <div>
                <span>Consciousness</span>
                <strong>
                  {request.handoverReport.observations.consciousness}
                </strong>
              </div>

              <div>
                <span>Breathing</span>
                <strong>
                  {request.handoverReport.observations.breathing}
                </strong>
              </div>

            </div>

            <p className="eo-discovery-note">
              <Clock size={15} />
              {" "}
              Received: {
                new Date(
                  request.requestedAt
                ).toLocaleString()
              }
            </p>

            {request.coordinationNotes && (
              <p>Notes: {request.coordinationNotes}</p>
            )}

            <details>

              <summary>
                <FileText size={18} />
                View Patient Handover Report
              </summary>

              <pre className="eo-handover-preview">
                {formatHandoverReport(
                  request.handoverReport
                )}
              </pre>

            </details>

            <HospitalResponseControls
              request={request}
              hospital={hospital}
            />

            <HospitalHandoverConfirmation
              request={request}
              hospital={hospital}
            />


          </article>

        ))

      )}

    </section>
  );
}
