import PatientAssessment from "./PatientAssessment.jsx";

import {
  submitPatientAssessment,
} from "../services/operationsService.js";
import {
  CheckCircle,
  Circle,
  Clock,
  Navigation,
  MapPin,
} from "lucide-react";

import {
  EMERGENCY_STATUS as S,
  getWorkflowProgress,
} from "../logic/emergencyWorkflow.js";

import {
  getAvailableEmergencyActions,
} from "../services/operationsService.js";

const stages = [
  S.ACCEPTED,
  S.EN_ROUTE,
  S.ARRIVED_AT_SCENE,
  S.PATIENT_ASSESSED,
  S.HOSPITAL_CONFIRMED,
  S.TRANSPORTING,
  S.ARRIVED_AT_HOSPITAL,
  S.HANDED_OVER,
  S.COMPLETED,
];

const actionLabels = {
  [S.EN_ROUTE]: "Start Journey",
  [S.ARRIVED_AT_SCENE]: "Confirm Arrival at Scene",
  [S.TRANSPORTING]: "Start Hospital Transport",
  [S.ARRIVED_AT_HOSPITAL]: "Confirm Hospital Arrival",
};

const waitingMessages = {
  [S.ARRIVED_AT_SCENE]:
    "Awaiting authorized paramedic assessment.",
  [S.PATIENT_ASSESSED]:
    "Awaiting receiving hospital confirmation.",
  [S.ARRIVED_AT_HOSPITAL]:
    "Awaiting hospital handover acknowledgment.",
  [S.HANDED_OVER]:
    "Awaiting authorized emergency closure.",
};

export default function EmergencyWorkflow({
  emergency,
  onStatusUpdate,
}) {
  if (!emergency) return null;

  const currentIndex = stages.indexOf(emergency.status);

  const progress =
    getWorkflowProgress(emergency.status) ?? 0;

  const actions =
    getAvailableEmergencyActions(emergency.id);

  const location = emergency.location;

  const validLocation =
    Number.isFinite(location?.latitude) &&
    Number.isFinite(location?.longitude) &&
    Math.abs(location.latitude) <= 90 &&
    Math.abs(location.longitude) <= 180;

  const navigationUrl = validLocation
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        `${location.latitude},${location.longitude}`
      )}&travelmode=driving&dir_action=navigate`
    : null;

  return (
    <section className="eo-workflow">
      <div className="eo-panel-heading">
        <div>
          <h2>Emergency Response Workflow</h2>
          <p>Current stage: {emergency.status}</p>
        </div>

        <strong>{progress}%</strong>
      </div>

      <div
        className="eo-progress-track"
        role="progressbar"
        aria-label="Workflow completion"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="eo-progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="eo-workflow-note">
        Progress represents completed workflow stages,
        not patient condition or survival probability.
      </p>

      <div className="eo-workflow-stages">
        {stages.map((stage, index) => {
          const completed = index < currentIndex;
          const current = index === currentIndex;

          return (
            <div
              key={stage}
              className={`eo-workflow-stage ${
                completed ? "completed" : ""
              } ${current ? "current" : ""}`}
            >
              {completed ? (
                <CheckCircle size={20} />
              ) : current ? (
                <Clock size={20} />
              ) : (
                <Circle size={20} />
              )}

              <span>{stage}</span>

              {current && (
                <small>Current stage</small>
              )}
            </div>
          );
        })}
      </div>

      {["Accepted", "En Route"].includes(
        emergency.status
      ) && (
        <div className="eo-navigation-box">
          <h3>
            <MapPin size={18} /> Accident Navigation
          </h3>

          {validLocation ? (
            <>
              <p>
                Latitude: {location.latitude}
              </p>

              <p>
                Longitude: {location.longitude}
              </p>

              <a
                className="eo-button maps"
                href={navigationUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation size={18} />
                Open Google Maps
              </a>

              <p className="eo-workflow-note">
                {emergency.isSimulation
                  ? "Simulated incident location. Google Maps provides real road directions."
                  : "Verify the destination before starting navigation."}
              </p>
            </>
          ) : (
            <p role="alert">
              GPS unavailable. Contact the dispatcher
              for verified location information.
            </p>
          )}
        </div>
      )}

      <div className="eo-actions">
        {actions.map((action) => (
          <button
            key={action}
            className="eo-button primary"
            onClick={() => onStatusUpdate(action)}
          >
            {actionLabels[action] || action}
          </button>
        ))}
      </div>

      {waitingMessages[emergency.status] && (
        <div className="eo-waiting-notice">
          <Clock size={18} />
          {waitingMessages[emergency.status]}
        </div>
      )}

      <div className="eo-timeline">
        <h3>Emergency Activity Timeline</h3>

        {emergency.timeline.map((event, index) => (
          <div
            className="eo-timeline-event"
            key={`${event.timestamp}-${index}`}
          >
            <CheckCircle size={18} />

            <div>
              <strong>{event.status}</strong>

              <p>
                {new Date(event.timestamp)
                  .toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
  {emergency.status === S.ARRIVED_AT_SCENE && (
  <PatientAssessment
    key={emergency.id}
    emergency={emergency}
    onSubmit={(assessment) => {
      submitPatientAssessment(
        emergency.id,
        assessment
      );

      onStatusUpdate();
    }}
  />
)}
}
