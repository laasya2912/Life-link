import CompletedEmergencyHistory from "../components/CompletedEmergencyHistory.jsx";
import EmergencyCompletion from "../components/EmergencyCompletion.jsx";
import OperationsStatusSync from "../components/OperationsStatusSync.jsx";

import HospitalTransportation from "../components/HospitalTransportation.jsx";import HospitalConfirmation from "../components/HospitalConfirmation.jsx";
import HandoverReport from "../components/HandoverReport.jsx";
import HospitalCoordinationRequest from "../components/HospitalCoordinationRequest.jsx";
import ClinicalHospitalMatching from "../components/ClinicalHospitalMatching.jsx";
import GoldenHourTracker from "../components/GoldenHourTracker.jsx";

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
  updateAmbulanceAvailability,
  acceptEmergency,
  declineEmergency,
  resetOperationsDemo,
  updateEmergencyStatus,
} from "../services/operationsService.js";

function StatCard({
  icon: Icon,
  label,
  value,
  description,
}) {
  return (
    <div className="eo-stat-card">

      <div className="eo-stat-icon">
        <Icon size={23} />
      </div>

      <div>
        <p>{label}</p>
        <h3>{value}</h3>
        <small>{description}</small>
      </div>

    </div>
  );
}

export default function AmbulanceDashboard() {
  const [ambulance, setAmbulance] =
    useState(getAmbulance);

  const [requests, setRequests] =
    useState(getEmergencyRequests);

  const [active, setActive] =
    useState(getActiveEmergency);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const pending = requests.filter(
    request => request.status === "Pending"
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

  function handleReset() {
    execute(
      resetOperationsDemo,
      "Emergency operations demo reset successfully."
    );
  }

  function handleAvailability(status) {
    execute(
      () => updateAmbulanceAvailability(status),
      `Ambulance marked ${status}.`
    );
  }

  function handleAccept(requestId) {
    execute(
      () => acceptEmergency(requestId),
      "Emergency accepted successfully."
    );
  }

  function handleDecline(requestId) {
    execute(
      () => declineEmergency(requestId),
      "Prototype emergency request declined."
    );
  }

  function handleStatusUpdate(nextStatus) {
    if (!nextStatus) {
      refresh();

      setMessage(
        "Patient assessment recorded successfully."
      );

      setError("");

      return;
    }

    if (!active) {
      setError("No active emergency.");
      return;
    }

    execute(
      () => updateEmergencyStatus(
        active.id,
        nextStatus
      ),

      `Emergency updated: ${nextStatus}`
    );
  }

  return (
    <>

      {/* Header */}

      <header className="eo-header">

        <div className="eo-brand">
          <Ambulance size={30} />

          <div>
            <h2>LifeLink AI</h2>
            <p>Emergency Operations</p>
          </div>
        </div>

        <div className="eo-header-right">

          <span className="eo-demo-badge">
            Simulation Mode
          </span>

          <span
            className={
              `eo-status ${ambulance.status.toLowerCase()}`
            }
          >
            {ambulance.status}
          </span>

        </div>

      </header>

      <main className="eo-container">

        {/* Page heading */}

        <div className="eo-heading">

          <div>
            <h1>Ambulance Dashboard</h1>

            <p>
              Manage emergency requests, patient
              assessments and response operations.
            </p>
          </div>

          <button
            className="eo-button secondary"
            onClick={handleReset}
          >
            <RefreshCw size={18} />
            Reset Demo
          </button>

        </div>

        {/* Prototype notice */}

        <div className="eo-demo-notice">

          <ShieldCheck size={22} />

          <div>
            <strong>Prototype Emergency Operations</strong>

            <p>
              This dashboard uses simulated emergency
              assignments. No actual ambulance,
              hospital or emergency service is contacted.
            </p>
          </div>

        </div>

        {/* Feedback */}

        {message && (
          <div
            className="eo-message success"
            role="status"
          >
            <CheckCircle size={19} />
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

        {/* Dashboard statistics */}

        <div className="eo-stats-grid">

          <StatCard
            icon={Ambulance}
            label="Ambulance Status"
            value={ambulance.status}
            description="Demo ambulance"
          />

          <StatCard
            icon={Bell}
            label="Pending Requests"
            value={pending.length}
            description="Awaiting response"
          />

          <StatCard
            icon={Activity}
            label="Active Emergency"
            value={active ? 1 : 0}
            description="Current assignment"
          />

          <StatCard
            icon={CheckCircle}
            label="Completed Trips"
            value={ambulance.completedTrips || 0}
            description="Completed demo responses"
          />

        </div>

        {/* Ambulance details */}

        <section className="eo-panel">

          <h2>
            <Ambulance size={23} />
            Ambulance Information
          </h2>

          <div className="eo-details-grid">

            <div>
              <span>Ambulance ID</span>
              <strong>{ambulance.id}</strong>
            </div>

            <div>
              <span>Vehicle Number</span>
              <strong>{ambulance.vehicleNumber}</strong>
            </div>

            <div>
              <span>Ambulance Type</span>
              <strong>{ambulance.type}</strong>
            </div>

            <div>
              <span>Driver</span>
              <strong>{ambulance.driverName}</strong>
            </div>

            <div>
              <span>Paramedic</span>
              <strong>{ambulance.paramedicName}</strong>
            </div>

            <div>
              <span>Availability</span>
              <strong>{ambulance.status}</strong>
            </div>

          </div>

          <div className="eo-registration-actions">

            <button
              className="eo-button primary"
              disabled={
                Boolean(active) ||
                ambulance.status === "Available"
              }
              onClick={() =>
                handleAvailability("Available")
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
                handleAvailability("Offline")
              }
            >
              Go Offline
            </button>

          </div>

          {active && (
            <p className="eo-discovery-note">
              Availability cannot be changed during
              an active emergency assignment.
            </p>
          )}

        </section>

        {/* Incoming emergency requests */}

        <section className="eo-panel">

          <h2>
            <Bell size={23} />
            Incoming Emergency Requests
          </h2>

          {pending.length === 0 ? (

            <div className="eo-empty-state">

              <Bell size={32} />

              <h3>No Pending Requests</h3>

              <p>
                New emergency requests will
                appear here.
              </p>

            </div>

          ) : (

            pending.map(request => (

              <article
                className="eo-emergency-card"
                key={request.id}
              >

                <div className="eo-discovery-header">

                  <div>
                    <h3>{request.emergencyType}</h3>

                    <p>
                      Incident ID: {request.incidentId}
                    </p>
                  </div>

                  <span className="eo-demo-badge">
                    {request.severity} — Demo
                  </span>

                </div>

                <div className="eo-details-grid">

                  <div>
                    <span>
                      <User size={15} />
                      Patient
                    </span>

                    <strong>
                      {request.patientName ||
                        "Unknown Patient"}
                    </strong>
                  </div>

                  <div>
                    <span>
                      <MapPin size={15} />
                      Location
                    </span>

                    <strong>
                      {request.locationLabel ||
                        "Location unavailable"}
                    </strong>
                  </div>

                  {request.isSimulation && (
                    <>

                      <div>
                        <span>Simulated Distance</span>

                        <strong>
                          {request.distance != null
                            ? `${request.distance} km`
                            : "Unknown"}
                        </strong>
                      </div>

                      <div>
                        <span>
                          <Clock size={15} />
                          Simulated ETA
                        </span>

                        <strong>
                          {request.estimatedArrival != null
                            ? `${request.estimatedArrival} min`
                            : "Unknown"}
                        </strong>
                      </div>

                    </>
                  )}

                </div>

                <p>{request.description}</p>

                <div className="eo-registration-actions">

                  <button
                    className="eo-button primary"
                    disabled={
                      ambulance.status !== "Available" ||
                      Boolean(active)
                    }
                    onClick={() =>
                      handleAccept(request.id)
                    }
                  >
                    <CheckCircle size={18} />
                    Accept Emergency
                  </button>

                  <button
                    className="eo-button secondary"
                    onClick={() =>
                      handleDecline(request.id)
                    }
                  >
                    Decline
                  </button>

                </div>

              </article>

            ))

          )}

        </section>

        {/* Active emergency */}

        <section className="eo-panel">

          <h2>
            <HeartPulse size={24} />
            Active Emergency
          </h2>

          {!active ? (

            <div className="eo-empty-state">

              <Activity size={35} />

              <h3>No Active Emergency</h3>

              <p>
                Accept an incoming emergency request
                to begin the response workflow.
              </p>

            </div>

          ) : (

            <div className="eo-active-card">

              <div className="eo-discovery-header">

                <div>

                  <h3>{active.emergencyType}</h3>

                  <p>
                    Incident ID: {active.incidentId}
                  </p>

                </div>

                <span className="eo-demo-badge">
                  {active.status}
                </span>

              </div>

              <div className="eo-details-grid">

                <div>
                  <span>Patient</span>

                  <strong>
                    {active.assessment?.patientName ||
                      active.patientName ||
                      "Unknown Patient"}
                  </strong>
                </div>

                <div>
                  <span>Accident Location</span>

                  <strong>
                    {active.locationLabel ||
                      "Location unavailable"}
                  </strong>
                </div>

                <div>
                  <span>Assigned Ambulance</span>
                  <strong>{active.ambulanceId}</strong>
                </div>

                <div>
                  <span>Accepted At</span>

                  <strong>
                    {active.acceptedAt
                      ? new Date(
                          active.acceptedAt
                        ).toLocaleString()
                      : "Not recorded"}
                  </strong>
                </div>

                <div>
                  <span>Current Status</span>
                  <strong>{active.status}</strong>
                </div>

                <div>
                  <span>Clinical Priority</span>

                  <strong>
                    {active.assessment?.clinicalPriority ||
                      "Not assessed"}
                  </strong>
                </div>

              </div>

              {/* Emergency workflow and assessment */}

              <GoldenHourTracker emergency={active} />

              <ClinicalHospitalMatching key={active.id + "-ClinicalHospitalMatching"} emergency={active} />

              <HospitalCoordinationRequest key={active.id + "-HospitalCoordinationRequest"} emergency={active} />

              <HandoverReport key={active.id + "-HandoverReport"} emergency={active} />
<HospitalConfirmation
  key={`confirmation-${active.id}`}
  emergency={active}
  onConfirmed={refresh}
/><HospitalTransportation
  key={`transport-${active.id}`}
  emergency={active}
/>
              <OperationsStatusSync
                emergency={active}
                onRefresh={refresh}
              />

              <EmergencyCompletion
                key={active.id}
                emergency={active}
                onCompleted={refresh}
              />

              <EmergencyWorkflow
                key={active.id}
                emergency={active}
                onStatusUpdate={handleStatusUpdate}
              />

              {/* Saved assessment summary */}

              {active.assessment && (

                <section className="eo-assessment">

                  <h2>
                    <ShieldCheck size={23} />
                    Recorded Patient Assessment
                  </h2>

                  <div className="eo-registration-details">

                    <div>
                      <span>Patient</span>

                      <strong>
                        {active.assessment.patientName}
                      </strong>
                    </div>

                    <div>
                      <span>Consciousness</span>

                      <strong>
                        {active.assessment.consciousness}
                      </strong>
                    </div>

                    <div>
                      <span>Breathing</span>

                      <strong>
                        {active.assessment.breathing}
                      </strong>
                    </div>

                    <div>
                      <span>Bleeding</span>

                      <strong>
                        {active.assessment.bleeding}
                      </strong>
                    </div>

                    <div>
                      <span>Clinical Priority</span>

                      <strong>
                        {active.assessment.clinicalPriority}
                      </strong>
                    </div>

                    <div>
                      <span>Assessed By</span>

                      <strong>
                        {active.assessment.assessorName}
                      </strong>
                    </div>

                    <div>
                      <span>Heart Rate</span>

                      <strong>
                        {active.assessment.vitals.heartRate
                          != null
                          ? `${active.assessment.vitals.heartRate} bpm`
                          : "Not recorded"}
                      </strong>
                    </div>

                    <div>
                      <span>SpO₂</span>

                      <strong>
                        {active.assessment.vitals.oxygenSaturation
                          != null
                          ? `${active.assessment.vitals.oxygenSaturation}%`
                          : "Not recorded"}
                      </strong>
                    </div>

                    <div>
                      <span>Respiratory Rate</span>

                      <strong>
                        {active.assessment.vitals.respiratoryRate
                          != null
                          ? `${active.assessment.vitals.respiratoryRate}/min`
                          : "Not recorded"}
                      </strong>
                    </div>

                    <div>
                      <span>Blood Pressure</span>

                      <strong>
                        {active.assessment.vitals.systolicBP
                          != null &&
                        active.assessment.vitals.diastolicBP
                          != null

                          ? `${active.assessment.vitals.systolicBP}/${active.assessment.vitals.diastolicBP} mmHg`

                          : "Incomplete or not recorded"}
                      </strong>
                    </div>

                  </div>

                  <p>
                    <strong>Observed Injuries:</strong>
                    {" "}
                    {active.assessment.observedInjuries ||
                      "Not recorded"}
                  </p>

                  <p>
                    <strong>Known Allergies:</strong>
                    {" "}
                    {active.assessment.knownAllergies}
                  </p>

                  <p>
                    <strong>Medical History:</strong>
                    {" "}
                    {active.assessment.knownMedicalHistory}
                  </p>

                  <p>
                    <strong>Interventions Performed:</strong>
                    {" "}
                    {active.assessment.interventionsPerformed ||
                      "Not recorded"}
                  </p>

                  <p>
                    <strong>Assessment Time:</strong>
                    {" "}
                    {new Date(
                      active.assessment.assessedAt
                    ).toLocaleString()}
                  </p>

                  <div className="eo-hospital-warning">
                    Prototype assessment only.
                    Clinical verification and secure
                    backend storage are pending.
                  </div>

                </section>

              )}

            </div>

          )}

        </section>

      <CompletedEmergencyHistory />
</main>

      <footer className="eo-footer">

        <p>
          LifeLink AI — Emergency Operations Module
        </p>

        <p>
          Prototype environment |
          No real emergency dispatch
        </p>

      </footer>

    </>
  );
}
