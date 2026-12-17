
import { useState } from "react";

import {
  FileText,
  Copy,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import {
  createHandoverReport,
  formatHandoverReport,
} from "../logic/handoverReport.js";

export default function HandoverReport({
  emergency,
}) {
  const [report, setReport] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!emergency?.assessment) {
    return null;
  }

  function generateReport() {
    try {
      const result = createHandoverReport(
        emergency
      );

      setReport(result);

      setMessage("Handover report generated.");
      setError("");

    } catch (err) {
      setError(err.message);
      setMessage("");
    }
  }

  async function copyReport() {
    try {
      if (!report) {
        throw new Error("Generate report first.");
      }

      if (!report.isSimulation) {
        throw new Error(
          "Copying real clinical records is disabled."
        );
      }

      if (!navigator.clipboard) {
        throw new Error("Clipboard unavailable.");
      }

      await navigator.clipboard.writeText(
        formatHandoverReport(report)
      );

      setMessage("Simulation report copied.");
      setError("");

    } catch (err) {
      setError(err.message);
      setMessage("");
    }
  }

  return (
    <section className="eo-handover">

      <div className="eo-discovery-header">

        <div>
          <h2>
            <FileText size={24} />
            Patient Handover Report
          </h2>

          <p>
            Prepare structured information for
            the receiving hospital.
          </p>
        </div>

        <span className="eo-demo-badge">
          Prototype
        </span>

      </div>

      <div className="eo-hospital-warning">
        <ShieldCheck size={20} />

        Report requires authorized medical review.
        No automatic hospital transmission occurs.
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

      <div className="eo-registration-actions">

        <button
          className="eo-button primary"
          onClick={generateReport}
        >
          <FileText size={18} />

          {report
            ? "Refresh Handover Report"
            : "Generate Handover Report"}
        </button>

        {report && (
          <button
            className="eo-button secondary"
            onClick={copyReport}
          >
            <Copy size={18} />
            Copy Report
          </button>
        )}

      </div>

      {report && (

        <>

          <div className="eo-registration-details">

            <div>
              <span>Report Type</span>
              <strong>Prehospital Handover</strong>
            </div>

            <div>
              <span>Incident</span>
              <strong>{report.incidentId}</strong>
            </div>

            <div>
              <span>Review Status</span>
              <strong>{report.reviewStatus}</strong>
            </div>

            <div>
              <span>Receiving Hospital</span>
              <strong>
                {report.destination.name ||
                  "Not confirmed"}
              </strong>
            </div>

          </div>

          <p className="eo-discovery-note">
            Generated at {
              new Date(
                report.generatedAt
              ).toLocaleString()
            }.
            Refresh the report after any emergency update.
          </p>

          <pre className="eo-handover-preview">
            {formatHandoverReport(report)}
          </pre>

        </>

      )}

      <div className="eo-handover-ai">

        <AlertTriangle size={21} />

        <div>

          <strong>AI-Assisted Summary</strong>

          <p>
            Member 4 integration pending.
            Structured handover reports remain
            available without AI.
          </p>

        </div>

      </div>

    </section>
  );
}
