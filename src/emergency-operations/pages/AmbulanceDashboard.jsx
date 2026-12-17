
import { useState } from "react";

import {
  Ambulance,
  Activity,
  Bell,
  MapPin,
  Clock,
  CheckCircle,
  HeartPulse,
  User,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import EmergencyWorkflow from "../components/EmergencyWorkflow.jsx";

import {
  getAmbulance,
  getEmergencyRequests,
  getActiveEmergency,
  acceptEmergency,
  declineEmergency,
  updateAmbulanceAvailability,
  resetOperationsDemo,
  updateEmergencyStatus,
} from "../services/operationsService.js";

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="eo-stat-card">
      <div className="eo-stat-icon">
        <Icon size={22} />
      </div>

      <p>{label}</p>
      <h2>{value}</h2>
    </div>
  );
}

export default function AmbulanceDashboard() {
  const [ambulance, setAmbulance] = useState(getAmbulance);

  const [requests, setRequests] = useState(
    getEmergencyRequests
  );

  const [active, setActive] = useState(
    getActiveEmergency
  );

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const pending = requests.filter(
    (request) => request.status === "Pending"
  );

  function refresh() {
    setAmbulance(getAmbulance());
    setRequests(getEmergencyRequests());
    setActive(getActiveEmergency());
  }

  function execute(action, successMessage) {
    try {
      action();
      refresh();
      setMessage(successMessage);
      setError("");
    } catch (err) {
      setError(err.message);
      setMessage("");
    }
  }

  return (
    <>
      {/* HEADER */}

      <header className="eo-header">
        <div className="eo-brand">
          <HeartPulse size={32} />

          <div>
            <h2>LIFELINK AI</h2>
            <span>Emergency Operations</span>
          </div>
        </div>

        <div className="eo-header-right">
          <span className="eo-demo-badge">
            <ShieldCheck size={15} />
            Simulation Mode
          </span>

          <span
            className={`eo-status ${ambulance.status.toLowerCase()}`}
          >
            {ambulance.status}
          </span>
        </div>
      </header>

      <main className="eo-container">

        {/* DASHBOARD HEADING */}

        <section className="eo-heading">
          <div>
            <p className="eo-eyebrow">
              EMERGENCY RESPONSE PORTAL
            </p>

            <h1>Ambulance Dashboard</h1>

            <p>
              Manage emergency requests, ambulance availability,
              patient transportation and emergency response.
            </p>
          </div>

          <button
            className="eo-button secondary"
            onClick={() =>
              execute(
                resetOperationsDemo,
                "Simulation reset successfully."
              )
            }
          >
            <RefreshCw size={17} />
            Reset Demo
          </button>
        </section>

        {/* SIMULATION NOTICE */}

        <div className="eo-demo-notice">
          This portal currently uses simulated emergency data.
          Google Maps provides real road directions, but no real
          ambulance or hospital is contacted.
        </div>

        {/* SUCCESS AND ERROR MESSAGES */}

        {message && (
          <div
            role="status"
            className="eo-message success"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="eo-message error"
          >
            {error}
          </div>
        )}

        {/* STATISTICS */}

        <section className="eo-stats-grid">
          <StatCard
            icon={Ambulance}
            label="Ambulance ID"
            value={ambulance.id}
          />

          <StatCard
            icon={Bell}
            label="Pending Requests"
            value={pending.length}
          />

          <StatCard
            icon={Activity}
            label="Active Emergencies"
            value={active ? 1 : 0}
          />

          <StatCard
            icon={CheckCircle}
            label="Completed Trips"
            value={ambulance.completedTrips}
          />
        </section>

        {/* AMBULANCE INFORMATION */}

        <section className="eo-panel">
          <div className="eo-panel-heading">
            <div>
              <h2>Ambulance Information</h2>

              <p>
                Vehicle and emergency response team
              </p>
            </div>

            <span
              className={`eo-status ${ambulance.status.toLowerCase()}`}
            >
              {ambulance.status}
            </span>
          </div>

          <div className="eo-details-grid">
            <div>
              <span>Vehicle Number</span>

              <strong>
                {ambulance.vehicleNumber}
              </strong>
            </div>

            <div>
              <span>Ambulance Type</span>

              <strong>
                {ambulance.type}
              </strong>
            </div>

            <div>
              <span>Driver</span>

              <strong>
                {ambulance.driverName}
              </strong>
            </div>

            <div>
              <span>Paramedic</span>

              <strong>
                {ambulance.paramedicName}
              </strong>
            </div>
          </div>

          {/* AVAILABILITY MANAGEMENT */}

          <div className="eo-actions">
            <button
              className="eo-button green"
              disabled={
                Boolean(active) ||
                ambulance.status === "Available"
              }
              onClick={() =>
                execute(
                  () =>
                    updateAmbulanceAvailability(
                      "Available"
                    ),
                  "Ambulance is now available."
                )
              }
            >
              Go Available
            </button>

            <button
              className="eo-button secondary"
              disabled={
                Boolean(active) ||
                ambulance.status === "Offline"
              }
              onClick={() =>
                execute(
                  () =>
                    updateAmbulanceAvailability(
                      "Offline"
                    ),
                  "Ambulance is now offline."
                )
              }
            >
              Go Offline
            </button>
          </div>
        </section>

        {/* INCOMING EMERGENCY REQUESTS */}

        <section className="eo-panel">
          <div className="eo-panel-heading">
            <div>
              <h2>Incoming Emergency Requests</h2>

              <p>
                Review and respond to emergency incident alerts
              </p>
            </div>

            <Bell size={23} />
          </div>

          {pending.length === 0 && (
            <div className="eo-empty">
              <CheckCircle size={36} />

              <h3>No pending emergency requests</h3>

              <p>
                New emergency requests will appear here.
              </p>
            </div>
          )}

          {pending.map((request) => (
            <article
              className="eo-emergency-card"
              key={request.id}
            >
              <div className="eo-panel-heading">
                <div>
                  <h3>{request.incidentId}</h3>

                  <p>{request.emergencyType}</p>
                </div>

                <span className="eo-severity">
                  {request.severity}
                  {request.isSimulation ? " — Demo" : ""}
                </span>
              </div>

              <div className="eo-info">
                <User size={18} />

                {request.patientName || "Unknown Patient"}
              </div>

              <div className="eo-info">
                <MapPin size={18} />

                {request.locationLabel ||
                  "Location verification required"}
              </div>

              <div className="eo-info">
                <Clock size={18} />

                {request.isSimulation &&
                Number.isFinite(request.estimatedArrival)
                  ? `${request.estimatedArrival} min estimated arrival (demo)`
                  : "Live route ETA unavailable"}
              </div>

              <div className="eo-info">
                <Activity size={18} />

                {request.isSimulation &&
                Number.isFinite(request.distance)
                  ? `${request.distance} km estimated distance (demo)`
                  : "Live road distance unavailable"}
              </div>

              <p className="eo-description">
                {request.description ||
                  "Emergency details awaiting verification."}
              </p>

              <div className="eo-actions">
                <button
                  className="eo-button primary"
                  disabled={
                    ambulance.status !== "Available" ||
                    Boolean(active)
                  }
                  onClick={() =>
                    execute(
                      () =>
                        acceptEmergency(request.id),
                      "Emergency accepted successfully."
                    )
                  }
                >
                  Accept Emergency
                </button>

                <button
                  className="eo-button secondary"
                  onClick={() =>
                    execute(
                      () =>
                        declineEmergency(request.id),
                      "Emergency request declined in simulation."
                    )
                  }
                >
                  Decline
                </button>
              </div>
            </article>
          ))}
        </section>

        {/* ACTIVE EMERGENCY */}

        <section className="eo-panel">
          <div className="eo-panel-heading">
            <div>
              <h2>Active Emergency</h2>

              <p>
                Manage the current emergency response
              </p>
            </div>

            <Activity size={24} />
          </div>

          {active ? (
            <div className="eo-active-card">
              <div className="eo-panel-heading">
                <div>
                  <h3>{active.incidentId}</h3>

                  <p>{active.emergencyType}</p>
                </div>

                <span className="eo-status busy">
                  {active.status}
                </span>
              </div>

              <div className="eo-info">
                <User size={18} />

                Patient:{" "}
                {active.patientName || "Unknown Patient"}
              </div>

              <div className="eo-info">
                <MapPin size={18} />

                Location:{" "}
                {active.locationLabel ||
                  "Location verification required"}
              </div>

              <div className="eo-info">
                <Ambulance size={18} />

                Assigned ambulance: {active.ambulanceId}
              </div>

              <div className="eo-info">
                <Clock size={18} />

                Accepted at:{" "}
                {active.acceptedAt
                  ? new Date(
                      active.acceptedAt
                    ).toLocaleString()
                  : "Not recorded"}
              </div>

              {/* EMERGENCY WORKFLOW INTEGRATION */}

              <EmergencyWorkflow
                emergency={active}
                onStatusUpdate={(nextStatus) =>
                  execute(
                    () =>
                      updateEmergencyStatus(
                        active.id,
                        nextStatus
                      ),
                    `Emergency updated: ${nextStatus}`
                  )
                }
              />
            </div>
          ) : (
            <div className="eo-empty">
              <Ambulance size={40} />

              <h3>No active emergency</h3>

              <p>
                Accept an emergency request to begin
                the response workflow.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}

      <footer className="eo-footer">
        LifeLink AI · Emergency Operations · Prototype
      </footer>
    </>
  );
}
