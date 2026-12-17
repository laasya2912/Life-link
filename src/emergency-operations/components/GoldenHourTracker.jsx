
import { useEffect, useState } from "react";

import {
  Timer,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";

import {
  calculateGoldenHour,
  formatElapsedTime,
} from "../logic/goldenHour.js";

const durationLabels = {
  acceptanceDelay: "Ambulance Acceptance",
  mobilizationDelay: "Ambulance Mobilization",
  sceneTravelTime: "Travel to Accident",
  assessmentTime: "Patient Assessment",
  hospitalCoordinationTime: "Hospital Coordination",
  transportTime: "Hospital Transportation",
  handoverDelay: "Hospital Handover Delay",
  totalResponseTime: "Total Response Time",
};

export default function GoldenHourTracker({
  emergency,
}) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () => clearInterval(timer);
  }, []);

  if (!emergency) return null;

  const tracker = calculateGoldenHour(
    emergency,
    now
  );

  if (!tracker.available) {
    return (
      <div className="eo-hospital-warning">
        <AlertTriangle size={20} />
        {tracker.reason}
      </div>
    );
  }

  return (
    <section className="eo-golden-hour">

      <div className="eo-discovery-header">

        <div>
          <h2>
            <Timer size={25} />
            Golden Hour Monitor
          </h2>

          <p>
            Incident: {tracker.incidentId}
          </p>
        </div>

        <span className="eo-demo-badge">
          {tracker.isSimulation
            ? "Simulation"
            : "Incident Record"}
        </span>

      </div>

      <div className="eo-golden-timers">

        <div className="eo-golden-timer">

          <span>Elapsed Response Time</span>

          <strong>
            {formatElapsedTime(
              tracker.elapsedSeconds
            )}
          </strong>

          <small>
            {tracker.trackingStopped
              ? "Tracking stopped"
              : "Elapsed-time monitoring"}
          </small>

        </div>

        <div className="eo-golden-timer reference">

          <span>60-Minute Reference Remaining</span>

          <strong>
            {formatElapsedTime(
              tracker.remainingSeconds
            )}
          </strong>

          <small>Operational reference only</small>

        </div>

      </div>

      <div className="eo-golden-progress">

        <div
          className={
            tracker.referenceExceeded
              ? "eo-golden-fill exceeded"
              : "eo-golden-fill"
          }
          style={{
            width: `${tracker.referenceProgress}%`,
          }}
        />

      </div>

      <div className="eo-golden-progress-labels">
        <span>Incident Start</span>
        <span>60-minute Reference</span>
      </div>

      <p className="eo-discovery-note">
        Timer source: {tracker.timeSource}.
        Started at {
          new Date(
            tracker.startedAt
          ).toLocaleString()
        }.
      </p>

      {tracker.referenceExceeded && (
        <div className="eo-hospital-warning">
          <AlertTriangle size={20} />

          Response has reached or exceeded the
          60-minute operational reference.
          Review coordination delays.
          Continue appropriate emergency care.
        </div>
      )}

      {tracker.handoverRecorded && (
        <div className="eo-message success">
          <CheckCircle size={20} />
          Hospital handover recorded.
        </div>
      )}

      <h3>Response Milestones</h3>

      <div className="eo-golden-milestones">

        {tracker.milestones.map(milestone => (
          <div
            className="eo-golden-milestone"
            key={milestone.status}
          >

            {milestone.recorded
              ? <CheckCircle
                  size={20}
                  color="#16a34a"
                />
              : <Clock
                  size={20}
                  color="#94a3b8"
                />
            }

            <div>
              <strong>{milestone.status}</strong>

              <small>
                {milestone.recorded
                  ? new Date(
                      milestone.timestamp
                    ).toLocaleTimeString()
                  : "Not recorded"}
              </small>
            </div>

            <span>
              {milestone.recorded
                ? formatElapsedTime(
                    milestone.elapsedSeconds
                  )
                : "Pending"}
            </span>

          </div>
        ))}

      </div>

      <h3>Response Time Breakdown</h3>

      <div className="eo-registration-details">

        {Object.entries(tracker.durations).map(
          ([key, seconds]) => (
            <div key={key}>

              <span>{durationLabels[key]}</span>

              <strong>
                {seconds === null
                  ? "Not recorded"
                  : formatElapsedTime(seconds)}
              </strong>

            </div>
          )
        )}

      </div>

      <p className="eo-discovery-note">
        The Golden Hour is an operational monitoring
        reference, not a guaranteed survival window.
        This tracker does not determine treatment,
        prognosis or patient outcome.
      </p>

    </section>
  );
}
