
import { useState, useEffect } from "react";

import {
  History,
  CheckCircle,
  Clock,
  Copy,
} from "lucide-react";

import {
  getCompletedEmergencies,
} from "../services/operationsService.js";

import {
  createHandoverReport,
  formatHandoverReport,
} from "../logic/handoverReport.js";

import {
  calculateGoldenHour,
  formatElapsedTime,
} from "../logic/goldenHour.js";

export default function CompletedEmergencyHistory() {
  const [records, setRecords] =
    useState(getCompletedEmergencies);

  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      setRecords(getCompletedEmergencies());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  async function copyReport(emergency) {
    try {
      const report = createHandoverReport(emergency);

      const completion = emergency.completion;

      const text = [
        formatHandoverReport(report),
        "",
        "EMERGENCY COMPLETION",
        "Status: Completed",
        "Completed by: " + completion.completedBy,
        "Completed at: " + completion.completedAt,
        "Notes: " + (completion.notes || "None"),
        "",
        "SIMULATION ONLY",
      ].join("\n");

      await navigator.clipboard.writeText(text);

      setMessage("Simulation response report copied.");

    } catch (err) {
      setMessage("Unable to copy report: " + err.message);
    }
  }

  return (
    <section className="eo-completed-history">

      <h2>
        <History size={24} />
        Completed Emergency History
      </h2>

      <p>
        Completed responses: {records.length}
      </p>

      {message && (
        <p role="status">{message}</p>
      )}

      {records.length === 0 && (
        <div className="eo-hospital-empty">
          No completed emergency responses yet.
        </div>
      )}

      {[...records].reverse().map(emergency => {
        const timing = calculateGoldenHour(emergency);

        return (
          <article
            key={emergency.id}
            className="eo-completed-record"
          >

            <h3>
              <CheckCircle size={22} />
              {emergency.incidentId}
            </h3>

            <div className="eo-registration-details">

              <div>
                <span>Emergency Type</span>
                <strong>{emergency.emergencyType}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>Completed</strong>
              </div>

              <div>
                <span>Receiving Hospital</span>
                <strong>
                  {emergency.confirmedHospital?.name}
                </strong>
              </div>

              <div>
                <span>Received By</span>
                <strong>
                  {emergency.handoverConfirmation?.receivedBy}
                </strong>
              </div>

              <div>
                <span>Completed By</span>
                <strong>
                  {emergency.completion?.completedBy}
                </strong>
              </div>

              <div>
                <span>Completed At</span>
                <strong>
                  {new Date(
                    emergency.completedAt
                  ).toLocaleString()}
                </strong>
              </div>

              <div>
                <span>
                  <Clock size={14} />
                  Time Until Handover
                </span>

                <strong>
                  {timing.available
                    ? formatElapsedTime(timing.elapsedSeconds)
                    : "Unavailable"}
                </strong>
              </div>

            </div>

            <details>
              <summary>View Response Timeline</summary>

              {emergency.timeline.map((event, index) => (
                <p key={index}>
                  {event.status} — {
                    new Date(event.timestamp).toLocaleString()
                  }
                </p>
              ))}

            </details>

            <button
              type="button"
              className="eo-button secondary"
              onClick={() => copyReport(emergency)}
            >
              <Copy size={18} />
              Copy Final Response Report
            </button>

          </article>
        );
      })}

      <small>
        Session-only simulated emergency records.
      </small>

    </section>
  );
}
