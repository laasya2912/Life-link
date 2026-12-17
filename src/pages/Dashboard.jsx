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

import {
  createSOS,
  getIncident,
  cancelIncident
} from "../services/api";

import Button from "../components/Button";
import SafetyOverview from "../components/SafetyOverview";
import Card from "../components/Card";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import EscalationFlow from "../components/EscalationFlow";

import "./Dashboard.css";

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
      const savedIncident = localStorage.getItem(
        "lifelink_incident"
      );

      return savedIncident
        ? JSON.parse(savedIncident)
        : null;

    } catch (error) {

      console.error("Unable to load incident:", error);

      localStorage.removeItem("lifelink_incident");

      return null;
    }
  });

  const [backendIncidentId, setBackendIncidentId] =
    useState(() => incident?.backendIncidentId || null);

  const [loading, setLoading] = useState(false);

  const [sosLoading, setSosLoading] = useState(false);

  const [error, setError] = useState("");

  const processingRef = useRef(false);

  const sosProcessingRef = useRef(false);

  const [victimStatuses, setVictimStatuses] = useState(() => {
    try {

      const savedStatus = localStorage.getItem(
        "lifelink_victim_status"
      );

      if (!savedStatus) {
        return {};
      }

      const parsedStatus = JSON.parse(savedStatus);

      return parsedStatus &&
        typeof parsedStatus === "object"
        ? parsedStatus
        : {};

    } catch (error) {

      console.error("Unable to load victim statuses:", error);

      return {};
    }
  });


  // ==========================================
  // SAVE INCIDENT
  // ==========================================

  const saveIncident = (updatedIncident) => {

    setIncident(updatedIncident);

    localStorage.setItem(
      "lifelink_incident",
      JSON.stringify(updatedIncident)
    );
  };


  // ==========================================
  // SIMULATE INCIDENT SIGNAL
  // ==========================================

  const handleSimulateSignal = () => {

    if (
      loading ||
      processingRef.current ||
      sosProcessingRef.current
    ) {
      return;
    }

    if (incident) {
      setError(
        "Reset the existing demo incident before starting another simulation."
      );
      return;
    }

    setError("");

    setShowModal(true);
  };


  // ==========================================
  // VALIDATE ACCIDENT SIGNAL
  // ==========================================

  const handleConfirmSignal = () => {

    if (
      loading ||
      processingRef.current ||
      sosProcessingRef.current ||
      incident
    ) {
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

        // Accident detection

        const detectionResult = detectAccident(signals);

        if (!detectionResult.detected) {
          throw new Error(
            "The received signals could not be validated as an accident."
          );
        }

        // Severity assessment

        const severityResult = assessSeverity(signals);

        // Simulated hospital matching

        const bestHospital = findBestHospital(
          hospitalData,
          signals.location.latitude,
          signals.location.longitude,
          severityResult.severity
        );

        // Simulated responder matching

        const nearestResponder =
          findNearestAvailableResponder(
            responderData
          );

        // Create local simulated incident

        const newIncident = {

          ...signals,
          ...detectionResult,
          ...severityResult,

          backendIncidentId: null,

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

          victimStatuses: {},

          createdAt: new Date().toISOString(),

          responseStatus: "Incident Validated",

          escalationStatus: "Pending"
        };

        setBackendIncidentId(null);

        setVictimStatuses({});

        localStorage.removeItem(
          "lifelink_victim_status"
        );

        saveIncident(newIncident);

      } catch (err) {

        console.error(
          "Incident processing error:",
          err
        );

        setError(
          err.message ||
          "Unable to process the incident signal."
        );

      } finally {

        setLoading(false);

        processingRef.current = false;
      }

    }, 800);
  };


  // ==========================================
  // VICTIM RESPONSE + BACKEND SOS
  // ==========================================

  const handleVictimResponse = async (
    victimId,
    status
  ) => {

    if (
      !incident ||
      loading ||
      processingRef.current ||
      sosProcessingRef.current
    ) {
      return;
    }

    if (
      !["safe", "need-help", "no-response"].includes(status)
    ) {
      return;
    }

    sosProcessingRef.current = true;

    setSosLoading(true);

    setError("");

    try {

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

      const escalationExists = Object.values(
        updatedVictimStatuses
      ).some(
        (value) =>
          value === "need-help" ||
          value === "no-response"
      );

      const everyVictimSafe =
        updatedVictims.length > 0 &&
        updatedVictims.every(
          (victim) =>
            updatedVictimStatuses[victim.id] === "safe"
        );

      let incidentId =
        backendIncidentId ||
        incident.backendIncidentId ||
        null;


      // ======================================
      // CREATE BACKEND SOS ONLY ONCE
      // ======================================

      if (escalationExists && !incidentId) {

        const rawLatitude =
          incident.location?.latitude;

        const rawLongitude =
          incident.location?.longitude;

        const latitude = Number(rawLatitude);

        const longitude = Number(rawLongitude);

        if (
          rawLatitude == null ||
          rawLongitude == null ||
          rawLatitude === "" ||
          rawLongitude === "" ||
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          Math.abs(latitude) > 90 ||
          Math.abs(longitude) > 180
        ) {
          throw new Error(
            "Invalid incident coordinates."
          );
        }

        const response = await createSOS({

          emergency_type: "road_accident",

          latitude: latitude,

          longitude: longitude,

          description:
            "Simulated accident detected. One or more victims require emergency assistance.",

          auto_detected: true,

          is_self: false
        });

        incidentId = response.id;

        if (!incidentId) {
          throw new Error(
            "Backend did not return an incident ID."
          );
        }

        setBackendIncidentId(incidentId);

        // Persist backend ID immediately

        saveIncident({
          ...incident,
          backendIncidentId: incidentId
        });
      }


      // ======================================
      // CANCEL SOS IF EVERY VICTIM IS SAFE
      // ======================================

      if (everyVictimSafe && incidentId) {

        const currentIncident =
          await getIncident(incidentId);

        if (
          currentIncident.status === "sos_triggered"
        ) {

          await cancelIncident(
            incidentId,
            "All simulated victims confirmed safe"
          );

        } else if (
          currentIncident.status !== "cancelled"
        ) {

          throw new Error(
            "Emergency response has already progressed and cannot be cancelled from the dashboard."
          );
        }

        incidentId = null;

        setBackendIncidentId(null);
      }


      // ======================================
      // UPDATE FRONTEND INCIDENT
      // ======================================

      const updatedIncident = {

        ...incident,

        backendIncidentId: incidentId,

        victims: updatedVictims,

        victimStatuses: updatedVictimStatuses,

        responseStatus: everyVictimSafe
          ? "All Victims Confirmed Safe"
          : escalationExists
            ? "Emergency Escalation Active"
            : "Victim Response Pending",

        escalationStatus: everyVictimSafe
          ? "Cancelled"
          : escalationExists
            ? "Active"
            : "Pending"
      };

      setVictimStatuses(
        updatedVictimStatuses
      );

      localStorage.setItem(
        "lifelink_victim_status",
        JSON.stringify(updatedVictimStatuses)
      );

      saveIncident(updatedIncident);

    } catch (err) {

      console.error(
        "SOS integration error:",
        err
      );

      setError(
        err.message ||
        "Unable to process emergency response."
      );

    } finally {

      sosProcessingRef.current = false;

      setSosLoading(false);
    }
  };


  // ==========================================
  // RESET INCIDENT
  // ==========================================

  const handleResetIncident = async () => {

    if (
      loading ||
      processingRef.current ||
      sosProcessingRef.current
    ) {
      return;
    }

    sosProcessingRef.current = true;

    setSosLoading(true);

    setError("");

    try {

      const incidentId =
        backendIncidentId ||
        incident?.backendIncidentId;

      if (incidentId) {

        const currentIncident =
          await getIncident(incidentId);

        if (
          currentIncident.status === "sos_triggered"
        ) {

          await cancelIncident(
            incidentId,
            "Simulated demo incident reset by user"
          );

        } else if (
          currentIncident.status !== "completed" &&
          currentIncident.status !== "cancelled"
        ) {

          throw new Error(
            "Emergency response is already in progress. Complete the workflow before resetting."
          );
        }
      }

      setIncident(null);

      setBackendIncidentId(null);

      setVictimStatuses({});

      setLoading(false);

      setShowModal(false);

      localStorage.removeItem(
        "lifelink_incident"
      );

      localStorage.removeItem(
        "lifelink_victim_status"
      );

    } catch (err) {

      console.error(
        "Reset incident error:",
        err
      );

      setError(
        err.message ||
        "Unable to reset incident."
      );

    } finally {

      sosProcessingRef.current = false;

      setSosLoading(false);
    }
  };


  // ==========================================
  // DERIVED STATES
  // ==========================================

  const escalationActive = Object.values(
    victimStatuses
  ).some(
    (status) =>
      status === "no-response" ||
      status === "need-help"
  );

  const allVictimsSafe =
    Boolean(incident?.victims?.length) &&
    incident.victims.every(
      (victim) =>
        victimStatuses[victim.id] === "safe"
    );

  const escalationSteps = incident
    ? getEscalationFlow(incident.responder)
    : [];

  const busy = loading || sosLoading;


  // ==========================================
  // DASHBOARD UI
  // ==========================================

  return (

    <div className="dashboard-page">

      <SafetyOverview
        incident={incident}
        loading={busy}
        allVictimsSafe={allVictimsSafe}
        escalationActive={escalationActive}
        onSimulate={handleSimulateSignal}
        onReset={handleResetIncident}
      />


      {/* ERROR MESSAGE */}

      {error && (

        <Card title="Processing Error">

          <div className="empty-state">

            <AlertTriangle size={40} />

            <h3>Something went wrong</h3>

            <p>{error}</p>

            <Button
              onClick={() => setError("")}
              disabled={busy}
            >
              Dismiss
            </Button>

          </div>

        </Card>
      )}


      {/* SIGNAL VALIDATION LOADING */}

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


      {/* BACKEND PROCESSING */}

      {sosLoading && (

        <Card title="Processing Emergency Request">

          <div className="empty-state">

            <Activity size={32} />

            <h3>
              Synchronizing with LifeLink backend...
            </h3>

            <p>
              Please wait while the emergency
              request is being processed.
            </p>

          </div>

        </Card>
      )}


      {/* ACTIVE INCIDENT */}

      {!loading &&
        incident &&
        incident.detected && (

        <>

          {/* BACKEND SOS RECORD */}

          {backendIncidentId && (

            <Card title="Backend SOS Record">

              <div className="info-row">

                <ShieldCheck size={24} />

                <div>

                  <strong>
                    Simulated SOS Recorded Successfully
                  </strong>

                  <p>
                    Incident ID:
                  </p>

                  <p
                    style={{
                      overflowWrap: "anywhere"
                    }}
                  >
                    {backendIncidentId}
                  </p>

                </div>

              </div>

              <StatusBadge
                status="Backend Connected"
                type="success"
              />

              <p className="assessment-text">
                The simulated incident was recorded
                through the LifeLink backend.
                This does not indicate that an
                ambulance has been dispatched.
              </p>

            </Card>
          )}


          {/* SIGNAL SOURCE */}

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


          {/* MAIN DASHBOARD GRID */}

          <div className="dashboard-grid">

            {/* SIGNAL VALIDATION */}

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
                    signals indicate a possible accident.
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


            {/* SEVERITY ASSESSMENT */}

            <Card title="Severity Assessment">

              <div className="info-row">

                <AlertTriangle size={22} />

                <div>

                  <strong>
                    {incident.severity || "UNKNOWN"}
                  </strong>

                  <p>
                    Risk score:{" "}
                    {incident.score ?? 0}
                  </p>

                </div>

              </div>

              <StatusBadge
                status={
                  incident.severity || "UNKNOWN"
                }
                type={
                  ["Critical", "High"].includes(
                    incident.severity
                  )
                    ? "danger"
                    : incident.severity === "Moderate"
                      ? "warning"
                      : "info"
                }
              />

              <p className="assessment-text">

                {incident.reason ||
                  "Severity was assessed using rule-based signal analysis."}

              </p>

              <p className="assessment-text">
                Simulated severity estimate,
                not a clinical assessment.
              </p>

            </Card>


            {/* INCIDENT LOCATION */}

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


            {/* RECOMMENDED HOSPITAL */}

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

                  {incident.hospital.specialties && (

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
                    No hospital in the simulated
                    dataset matches the requirements.
                  </p>

                </div>

              )}

            </Card>


            {/* NEAREST RESPONDER */}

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
                    status="Mock Data"
                    type="info"
                  />

                  <p className="assessment-text">

                    Selected automatically from
                    the simulated responder dataset.

                  </p>

                </>

              ) : (

                <div className="empty-state">

                  <ShieldCheck size={32} />

                  <h3>
                    No responder available
                  </h3>

                  <p>
                    No responder is available
                    in the simulated dataset.
                  </p>

                </div>

              )}

            </Card>

          </div>


          {/* RECEIVED SIGNAL SUMMARY */}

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


          {/* VICTIM CONFIRMATION */}

          <Card title="Victim Confirmation">

            <div className="info-row">

              <Users size={24} />

              <div>

                <strong>
                  Confirm the status of each victim
                </strong>

                <p>
                  Each simulated victim has a
                  separate response. Victims requiring
                  help trigger one shared backend
                  emergency incident.
                </p>

              </div>

            </div>

            <div className="signal-list">

              {(incident.victims || []).map(
                (victim) => {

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


                      {/* VICTIM RESPONSE BUTTONS */}

                      {!status && (

                        <div className="modal-actions">

                          <Button
                            disabled={busy}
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
                            disabled={busy}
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
                            disabled={busy}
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


                      {/* RESPONSE RECEIVED */}

                      {status && (

                        <div className="info-row">

                          {status === "safe" ? (

                            <UserCheck size={22} />

                          ) : status === "need-help" ? (

                            <LifeBuoy size={22} />

                          ) : (

                            <UserX size={22} />

                          )}

                          <div>

                            <strong>

                              {status === "safe"
                                ? "Victim Confirmed Safe"
                                : status === "need-help"
                                  ? "Victim Requested Emergency Help"
                                  : "No Response Detected"}

                            </strong>

                            <p>

                              {status === "safe"
                                ? "This simulated victim has been marked safe."
                                : "This simulated victim requires emergency assistance."}

                            </p>

                          </div>

                        </div>

                      )}

                    </div>

                  );
                }
              )}

            </div>

          </Card>


          {/* EMERGENCY ESCALATION */}

          {escalationActive && (

            <Card title="Emergency Escalation">

              <p className="assessment-text">

                One or more simulated victims
                require emergency assistance.
                The following flow demonstrates
                emergency contact notification,
                responder coordination and dispatch.

              </p>

              <EscalationFlow
                steps={escalationSteps}
                escalation={{
                  status: "active"
                }}
              />

              <p className="assessment-text">
                This timeline is a simulation,
                not live dispatch confirmation.
              </p>

            </Card>

          )}


          {/* EMERGENCY RESPONSE STATUS */}

          <Card title="Emergency Response Status">

            <div className="info-row">

              <ShieldCheck size={22} />

              <div>

                <strong>

                  {allVictimsSafe
                    ? "All Victims Safe"
                    : escalationActive
                      ? backendIncidentId
                        ? "Emergency SOS Recorded"
                        : "Emergency Response Pending"
                      : "Victim Responses Pending"}

                </strong>

                <p>

                  {allVictimsSafe
                    ? "Both simulated victims have confirmed they are safe."
                    : escalationActive
                      ? backendIncidentId
                        ? "A simulated SOS has been recorded in the backend. Ambulance assignment is managed separately."
                        : "Emergency assistance is required. Backend SOS confirmation is pending."
                      : "Incident validated successfully. Waiting for each victim to provide an individual response."}

                </p>

              </div>

            </div>

            <StatusBadge
              status={
                allVictimsSafe
                  ? "Completed"
                  : escalationActive
                    ? backendIncidentId
                      ? "SOS Recorded"
                      : "SOS Pending"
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


          {/* PROTOTYPE DATA NOTICE */}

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

              Victim Responses: Local Simulation

              <br />

              Backend SOS:{" "}

              {backendIncidentId
                ? "Recorded"
                : "Not Created"}

              <br />

              Dispatch: Simulation Only

              <br />

              Estimated response times are simulated
              and do not guarantee real-world arrival.

            </p>

          </Card>


          {/* RESET BUTTON */}

          <div className="modal-actions">

            <Button
              onClick={handleResetIncident}
              disabled={busy}
            >

              {sosLoading
                ? "Processing..."
                : "Reset Demo Incident"}

            </Button>

          </div>

        </>

      )}


      {/* INCOMING SIGNAL MODAL */}

      <Modal

        isOpen={showModal}

        title="Incoming Incident Signal"

        onClose={() => {

          if (!busy) {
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

            LIFELINK has received a simulated
            signal set from an authorized
            connected source.

          </p>

          <StatusBadge
            status="Simulation"
            type="info"
          />

        </div>


        <div className="modal-actions">

          <Button
            onClick={() => setShowModal(false)}
            disabled={busy}
          >

            Cancel

          </Button>


          <Button
            onClick={handleConfirmSignal}
            disabled={busy}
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