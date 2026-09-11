import { useRef, useState } from "react";
import {
  AlertTriangle,
  MapPin,
  Hospital,
  Activity,
  ShieldCheck,
  Radio,
  UserCheck,
  UserX,
  LifeBuoy,
  Users
} from "lucide-react";

import Button from "../components/Button";
import Card from "../components/Card";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import MapView from "../components/MapView";
import EscalationFlow from "../components/EscalationFlow";

import incidentData from "../data/incidents.json";
import hospitalData from "../data/hospitals.json";
import responderData from "../data/responders.json";

import { detectAccident } from "../logic/crashDetection";
import { assessSeverity } from "../logic/severityEngine";
import { findBestHospital } from "../logic/hospitalMatcher";
import {
  getEscalationFlow,
  findNearestAvailableResponder
} from "../logic/escalation";

function Dashboard() {
  const [showModal, setShowModal] = useState(false);

  const [incident, setIncident] = useState(() => {
    try {
      const savedIncident = localStorage.getItem("lifelink_incident");

      if (savedIncident) {
        return JSON.parse(savedIncident);
      }

      return null;
    } catch (error) {
      console.error("Unable to load saved incident:", error);
      localStorage.removeItem("lifelink_incident");
      return null;
    }
  });

  const [loading, setLoading] = useState(false);

  const [victimStatuses, setVictimStatuses] = useState(() => {
    try {
      const savedStatus = localStorage.getItem(
        "lifelink_victim_status"
      );

      if (!savedStatus) {
        return {};
      }

      const parsedStatus = JSON.parse(savedStatus);

      if (parsedStatus && typeof parsedStatus === "object") {
        return parsedStatus;
      }

      return {
        1: parsedStatus
      };
    } catch (error) {
      console.error("Unable to load victim status:", error);

      const legacyStatus = localStorage.getItem(
        "lifelink_victim_status"
      );

      return legacyStatus
        ? { 1: legacyStatus }
        : {};
    }
  });

  const [error, setError] = useState("");

  /*
   * Prevents rapid double submission.
   */
  const processingRef = useRef(false);

  /*
   * Open the simulated incoming signal modal.
   */
  const handleSimulateSignal = () => {
    if (loading || processingRef.current) {
      return;
    }

    setError("");
    setShowModal(true);
  };

  /*
   * Validate and process the simulated accident signal.
   */
  const handleConfirmSignal = () => {
    if (loading || processingRef.current) {
      return;
    }

    processingRef.current = true;

    setError("");
    setLoading(true);
    setShowModal(false);

    setTimeout(() => {
      try {
        if (!incidentData || incidentData.length === 0) {
          throw new Error(
            "No incident signal data is available."
          );
        }

        const signals = incidentData[0];

        /*
         * STEP 1
         * Validate incoming signals.
         */
        const detectionResult = detectAccident(signals);

        if (!detectionResult.detected) {
          throw new Error(
            "The received signals could not be validated as an accident."
          );
        }

        /*
         * STEP 2
         * Assess severity using rule-based logic.
         */
        const severityResult = assessSeverity(signals);

        /*
         * STEP 3
         * Match the most suitable available hospital.
         */
        const bestHospital = findBestHospital(
          hospitalData,
          signals.location.latitude,
          signals.location.longitude,
          severityResult.severity
        );

        /*
         * STEP 4
         * Find nearest available verified responder.
         */
        const nearestResponder =
          findNearestAvailableResponder(
            responderData
          );

        /*
         * STEP 5
         * Create incident with two independent victims.
         */
        const newIncident = {
          ...signals,
          ...detectionResult,
          ...severityResult,

          hospital: bestHospital || null,
          responder: nearestResponder || null,

          victims: [
            {
              id: 1,
              name: "Victim 1",
              severity: severityResult.severity,
              status: "Awaiting Response",
              hospital: bestHospital || null,
              responder: nearestResponder || null
            },
            {
              id: 2,
              name: "Victim 2",
              severity: "Moderate",
              status: "Awaiting Response",
              hospital: bestHospital || null,
              responder: null
            }
          ],

          createdAt: new Date().toISOString(),

          responseStatus: "Incident Validated",

          escalationStatus: "Pending"
        };

        /*
         * STEP 6
         * Save incident.
         */
        setIncident(newIncident);

        localStorage.setItem(
          "lifelink_incident",
          JSON.stringify(newIncident)
        );

        /*
         * Reset victim responses for a new incident.
         */
        setVictimStatuses({});

        localStorage.removeItem(
          "lifelink_victim_status"
        );

        setLoading(false);
      } catch (err) {
        console.error(
          "Incident processing error:",
          err
        );

        setError(
          "Unable to process the incident signal. Please try again."
        );

        setLoading(false);
      } finally {
        processingRef.current = false;
      }
    }, 800);
  };

  /*
   * Handle each victim independently.
   *
   * safe       -> tracking stops for that victim
   * need-help  -> emergency escalation
   * no-response -> emergency escalation
   */
  const handleVictimResponse = (
    victimId,
    status
  ) => {
    if (!incident) {
      return;
    }

    const updatedVictimStatuses = {
      ...victimStatuses,
      [victimId]: status
    };

    const updatedVictims = (
      incident.victims || []
    ).map((victim) => {
      if (victim.id !== victimId) {
        return victim;
      }

      let statusText = "No Response";

      if (status === "safe") {
        statusText = "Safe";
      } else if (status === "need-help") {
        statusText = "Needs Help";
      }

      return {
        ...victim,
        status: statusText
      };
    });

    setVictimStatuses(updatedVictimStatuses);

    localStorage.setItem(
      "lifelink_victim_status",
      JSON.stringify(updatedVictimStatuses)
    );

    /*
     * Escalation remains active if at least one
     * victim needs help or has not responded.
     */
    const escalationExists = Object.values(
      updatedVictimStatuses
    ).some(
      (statusValue) =>
        statusValue === "need-help" ||
        statusValue === "no-response"
    );

    /*
     * Check whether every victim is safe.
     */
    const allVictimsSafe =
      (incident.victims || []).length > 0 &&
      (incident.victims || []).every(
        (victim) =>
          updatedVictimStatuses[victim.id] === "safe"
      );

    const updatedIncident = {
      ...incident,

      victims: updatedVictims,

      victimStatuses: updatedVictimStatuses,

      responseStatus: allVictimsSafe
        ? "All Victims Confirmed Safe"
        : escalationExists
          ? "Emergency Escalation Active"
          : "Victim Response Pending",

      escalationStatus: allVictimsSafe
        ? "Cancelled"
        : escalationExists
          ? "Active"
          : "Pending"
    };

    setIncident(updatedIncident);

    localStorage.setItem(
      "lifelink_incident",
      JSON.stringify(updatedIncident)
    );
  };

  /*
   * Reset the complete demo.
   */
  const handleResetIncident = () => {
    setIncident(null);

    setVictimStatuses({});

    setError("");

    setLoading(false);

    setShowModal(false);

    processingRef.current = false;

    localStorage.removeItem(
      "lifelink_incident"
    );

    localStorage.removeItem(
      "lifelink_victim_status"
    );
  };

  /*
   * Determine whether at least one victim
   * requires emergency escalation.
   */
  const escalationActive = Object.values(
    victimStatuses
  ).some(
    (status) =>
      status === "no-response" ||
      status === "need-help"
  );

  /*
   * Determine whether every victim is safe.
   */
  const allVictimsSafe =
    Boolean(incident?.victims?.length) &&
    incident.victims.every(
      (victim) =>
        victimStatuses[victim.id] === "safe"
    );

  /*
   * Get escalation timeline.
   */
  const escalationSteps = incident
    ? getEscalationFlow(incident.responder)
    : [];

  return (
    <div className="dashboard-page">

      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="dashboard-header">
        <div>
          <p className="dashboard-label">
            EMERGENCY RESPONSE SYSTEM
          </p>

          <h1>
            LIFELINK Emergency Dashboard
          </h1>

          <p>
            Intelligent incident detection and
            emergency coordination.
          </p>
        </div>

        <StatusBadge
          status="System Active"
          type="success"
        />
      </div>


      {/* =====================================================
          SIMULATION CONTROL
      ====================================================== */}

      <div className="emergency-action">
        <div>
          <h2>
            Incident Signal Simulation
          </h2>

          <p>
            Demo control: generate simulated incoming
            signals from authorized connected sources.
          </p>
        </div>

        <Button
          onClick={handleSimulateSignal}
          disabled={
            loading ||
            processingRef.current
          }
        >
          <Radio size={18} />

          {loading
            ? "Validating..."
            : "Simulate Incoming Signal"}
        </Button>
      </div>


      {/* =====================================================
          ERROR
      ====================================================== */}

      {error && (
        <Card title="Processing Error">
          <div className="empty-state">

            <AlertTriangle size={40} />

            <h3>
              Something went wrong
            </h3>

            <p>
              {error}
            </p>

            <Button
              onClick={handleSimulateSignal}
              disabled={loading}
            >
              Try Again
            </Button>

          </div>
        </Card>
      )}


      {/* =====================================================
          LOADING
      ====================================================== */}

      {loading && (
        <Card title="Signal Validation">
          <div className="empty-state">

            <Activity size={40} />

            <h3>
              Validating incoming incident signals...
            </h3>

            <p>
              LIFELINK is analyzing the simulated
              signal set.
            </p>

          </div>
        </Card>
      )}


      {/* =====================================================
          NO INCIDENT
      ====================================================== */}

      {!loading &&
        !incident &&
        !error && (
          <Card title="Waiting for Incident Signal">

            <div className="empty-state">

              <Radio size={40} />

              <h3>
                No active incident
              </h3>

              <p>
                Use the demo control to simulate
                an incoming incident signal.
              </p>

            </div>

          </Card>
        )}


      {/* =====================================================
          ACTIVE INCIDENT
      ====================================================== */}

      {!loading &&
        incident &&
        incident.detected && (
          <>

            {/* =================================================
                SIGNAL SOURCE
            ================================================== */}

            <Card title="Incident Signal Source">

              <div className="info-row">

                <Radio size={24} />

                <div>

                  <strong>
                    Signal Source:{" "}
                    {incident.signalSource ||
                      "Simulated Vehicle + Phone Sensors"}
                  </strong>

                  <p>
                    LIFELINK received simulated signals
                    representing data from authorized
                    connected sources.
                  </p>

                </div>

              </div>

              <StatusBadge
                status="Simulated"
                type="info"
              />

            </Card>


            {/* =================================================
                MAIN GRID
            ================================================== */}

            <div className="dashboard-grid">

              {/* ===============================================
                  SIGNAL VALIDATION
              ================================================ */}

              <Card title="Signal Validation">

                <div className="info-row">

                  <Activity size={22} />

                  <div>

                    <strong>
                      Incident Signal Validated
                    </strong>

                    <p>
                      {incident.signalsConfirmed ??
                        incident.signalCount ??
                        incident.detectedSignals?.length ??
                        0}{" "}
                      signals indicate a possible
                      accident.
                    </p>

                  </div>

                </div>

                <StatusBadge
                  status="Validated"
                  type="success"
                />

                <p className="assessment-text">
                  Detection confidence:{" "}
                  {incident.confidence ?? 0}%
                </p>

              </Card>


              {/* ===============================================
                  SEVERITY
              ================================================ */}

              <Card title="Severity Assessment">

                <div className="info-row">

                  <AlertTriangle size={22} />

                  <div>

                    <strong>
                      {incident.severity ||
                        "UNKNOWN"}
                    </strong>

                    <p>
                      Risk score:{" "}
                      {incident.score ?? 0}
                    </p>

                  </div>

                </div>

                <StatusBadge
                  status={
                    incident.severity ||
                    "UNKNOWN"
                  }
                  type={
                    incident.severity ===
                    "Critical"
                      ? "danger"
                      : incident.severity ===
                        "Moderate"
                        ? "warning"
                        : "success"
                  }
                />

                <p className="assessment-text">
                  {incident.reason ||
                    "Severity was assessed using rule-based signal analysis."}
                </p>

              </Card>


              {/* ===============================================
                  LOCATION
              ================================================ */}

              <Card title="Incident Location">

                <div className="info-row">

                  <MapPin size={22} />

                  <div>

                    <strong>
                      Location:{" "}
                      {incident.location?.status ||
                        "Simulated GPS"}
                    </strong>

                    <p>
                      Latitude:{" "}
                      {incident.location?.latitude}
                    </p>

                    <p>
                      Longitude:{" "}
                      {incident.location?.longitude}
                    </p>

                  </div>

                </div>

                <StatusBadge
                  status="Simulated"
                  type="info"
                />

              </Card>


              {/* ===============================================
                  HOSPITAL
              ================================================ */}

              <Card title="Recommended Hospital">

                {incident.hospital ? (
                  <>

                    <div className="info-row">

                      <Hospital size={22} />

                      <div>

                        <strong>
                          {incident.hospital.name}
                        </strong>

                        <p>
                          {incident.hospital.distance}{" "}
                          km away
                          {" • "}
                          Trauma Level{" "}
                          {incident.hospital.traumaLevel}
                        </p>

                      </div>

                    </div>

                    <StatusBadge
                      status="Mock Data"
                      type="info"
                    />

                    {incident.hospital
                      .specialties && (
                      <p className="assessment-text">
                        Specialties:{" "}
                        {incident.hospital.specialties.join(
                          ", "
                        )}
                      </p>
                    )}

                  </>
                ) : (
                  <div className="empty-state">

                    <Hospital size={32} />

                    <h3>
                      No suitable hospital found
                    </h3>

                    <p>
                      No available hospital matches
                      the emergency requirements.
                    </p>

                  </div>
                )}

              </Card>


              {/* ===============================================
                  RESPONDER
              ================================================ */}

              <Card title="Nearest Verified Responder">

                {incident.responder ? (
                  <>

                    <div className="info-row">

                      <ShieldCheck size={22} />

                      <div>

                        <strong>
                          {incident.responder.name}
                        </strong>

                        <p>
                          {incident.responder.role}
                        </p>

                        <p>
                          {incident.responder.distance}{" "}
                          km away
                        </p>

                      </div>

                    </div>

                    <StatusBadge
                      status="Available"
                      type="success"
                    />

                    <p className="assessment-text">
                      Selected automatically from
                      available verified responders.
                    </p>

                  </>
                ) : (
                  <div className="empty-state">

                    <ShieldCheck size={32} />

                    <h3>
                      No responder available
                    </h3>

                    <p>
                      No verified responder is
                      currently available.
                    </p>

                  </div>
                )}

              </Card>

            </div>


            {/* =================================================
                MAP
            ================================================== */}

            <Card title="Incident Location Map">

              <MapView
                latitude={
                  incident.location?.latitude
                }
                longitude={
                  incident.location?.longitude
                }
                hospitals={hospitalData}
                recommendedHospital={
                  incident.hospital
                }
              />

            </Card>


            {/* =================================================
                SIGNAL SUMMARY
            ================================================== */}

            <Card title="Received Signal Summary">

              <div className="signal-list">

                {incident.detectedSignals?.map(
                  (signal, index) => (
                    <div
                      className="signal-item"
                      key={`${signal}-${index}`}
                    >

                      <span>
                        {signal}
                      </span>

                      <StatusBadge
                        status="Detected"
                        type="danger"
                      />

                    </div>
                  )
                )}

              </div>

            </Card>


            {/* =================================================
                VICTIM CONFIRMATION
            ================================================== */}

            <Card title="Victim Confirmation">

              <div className="info-row">

                <Users size={24} />

                <div>

                  <strong>
                    Confirm the status of each victim
                  </strong>

                  <p>
                    Each injured person has a separate
                    response. LIFELINK escalates only
                    the victims who need emergency help
                    or do not respond.
                  </p>

                </div>

              </div>


              <div className="signal-list">

                {(incident.victims || [
                  {
                    id: 1,
                    name: "Victim 1",
                    severity:
                      incident.severity
                  },
                  {
                    id: 2,
                    name: "Victim 2",
                    severity: "Moderate"
                  }
                ]).map((victim) => {

                  const status =
                    victimStatuses[victim.id];

                  return (
                    <div
                      className="signal-item"
                      key={victim.id}
                      style={{
                        display: "block",
                        width: "100%"
                      }}
                    >

                      <div>

                        <strong>
                          {victim.name}
                        </strong>

                        <p>
                          Severity:{" "}
                          {victim.severity}
                        </p>

                      </div>


                      {/* =========================
                          NO RESPONSE YET
                      ========================== */}

                      {!status && (
                        <div className="modal-actions">

                          <Button
                            onClick={() =>
                              handleVictimResponse(
                                victim.id,
                                "safe"
                              )
                            }
                          >
                            <UserCheck size={18} />
                            I'm Safe
                          </Button>


                          <Button
                            onClick={() =>
                              handleVictimResponse(
                                victim.id,
                                "need-help"
                              )
                            }
                          >
                            <LifeBuoy size={18} />
                            I Need Help
                          </Button>


                          <Button
                            onClick={() =>
                              handleVictimResponse(
                                victim.id,
                                "no-response"
                              )
                            }
                          >
                            <UserX size={18} />
                            No Response
                          </Button>

                        </div>
                      )}


                      {/* =========================
                          RESPONSE RECEIVED
                      ========================== */}

                      {status && (
                        <div className="info-row">

                          {status === "safe" ? (
                            <UserCheck size={22} />
                          ) : status ===
                            "need-help" ? (
                            <LifeBuoy size={22} />
                          ) : (
                            <UserX size={22} />
                          )}

                          <div>

                            <strong>

                              {status ===
                              "safe"
                                ? "Victim Confirmed Safe"
                                : status ===
                                  "need-help"
                                  ? "Victim Requested Emergency Help"
                                  : "No Response Detected"}

                            </strong>

                            <p>

                              {status ===
                              "safe"
                                ? "Emergency tracking is stopped for this victim."
                                : "Emergency escalation is active for this victim."}

                            </p>

                          </div>

                        </div>
                      )}

                    </div>
                  );
                })}

              </div>

            </Card>


            {/* =================================================
                ESCALATION
            ================================================== */}

            {escalationActive && (
              <Card title="Emergency Escalation">

                <p className="assessment-text">
                  One or more victims require
                  emergency assistance. LIFELINK
                  demonstrates escalation through
                  emergency contacts, verified responders
                  and emergency dispatch.
                </p>

                <EscalationFlow
                  steps={escalationSteps}
                  escalation={{
                    status: "active"
                  }}
                />

              </Card>
            )}


            {/* =================================================
                RESPONSE STATUS
            ================================================== */}

            <Card title="Emergency Response Status">

              <div className="info-row">

                <ShieldCheck size={22} />

                <div>

                  <strong>
                    {allVictimsSafe
                      ? "All Victims Safe"
                      : escalationActive
                        ? "Emergency Response Active"
                        : "Victim Responses Pending"}
                  </strong>

                  <p>

                    {allVictimsSafe
                      ? "Both victims have confirmed they are safe. Emergency escalation has been cancelled."

                      : escalationActive
                        ? "Emergency contacts, responder coordination and dispatch simulation are active for the victims who need help."

                        : "Incident validated successfully. Waiting for each victim to provide an individual response."}

                  </p>

                </div>

              </div>

              <StatusBadge
                status={
                  allVictimsSafe
                    ? "Completed"
                    : escalationActive
                      ? "Escalation Active"
                      : "Response Pending"
                }
                type={
                  allVictimsSafe
                    ? "success"
                    : escalationActive
                      ? "danger"
                      : "info"
                }
              />

            </Card>


            {/* =================================================
                PROTOTYPE NOTICE
            ================================================== */}

            <Card title="Prototype Data Notice">

              <p className="assessment-text">

                Location: Simulated GPS

                <br />

                Signal Source: Simulated

                <br />

                Hospital Availability: Mock Data

                <br />

                Responder Availability: Mock Data

                <br />

                Dispatch: Simulation

                <br />

                Estimated response times are simulated
                and do not guarantee real-world arrival.

              </p>

            </Card>


            {/* =================================================
                RESET
            ================================================== */}

            <div className="modal-actions">

              <Button
                onClick={handleResetIncident}
              >
                Reset Demo Incident
              </Button>

            </div>

          </>
        )}


      {/* =====================================================
          INCOMING SIGNAL MODAL
      ====================================================== */}

      <Modal
        isOpen={showModal}
        title="Incoming Incident Signal"
        onClose={() => {
          if (!loading) {
            setShowModal(false);
          }
        }}
      >

        <div className="modal-alert">

          <Radio size={40} />

          <h3>
            Simulated incident signal received
          </h3>

          <p>
            LIFELINK has received a simulated signal
            set from an authorized connected source.
          </p>

          <StatusBadge
            status="Simulation"
            type="info"
          />

        </div>


        <div className="modal-actions">

          <Button
            onClick={() =>
              setShowModal(false)
            }
            disabled={loading}
          >
            Cancel
          </Button>


          <Button
            onClick={handleConfirmSignal}
            disabled={
              loading ||
              processingRef.current
            }
          >
            {loading
              ? "Validating..."
              : "Validate Signal"}
          </Button>

        </div>

      </Modal>

    </div>
  );
}

export default Dashboard;