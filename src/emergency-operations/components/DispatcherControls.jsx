import { useState } from "react";
import {
  Ambulance,
  AlertTriangle,
  CheckCircle
} from "lucide-react";

import {
  getAmbulance,
  getEmergencyRequests
} from "../services/operationsService.js";

import {
  createEscalation
} from "../logic/escalationEngine.js";

export default function DispatcherControls({ overview }) {
  const [selected, setSelected] = useState("");
  const [offers, setOffers] = useState({});
  const [escalations, setEscalations] = useState([]);
  const [message, setMessage] = useState("");

  const pending = overview.emergencies.filter(
    item => item.status === "Pending"
  );

  const incident = pending.find(
    item => item.id === selected
  );

  const ambulance = overview.ambulance;

  function escalate(item, type) {
    if (!item) return;

    try {
      const record = createEscalation(
        item.incidentId,
        type
      );

      setEscalations(previous => [
        ...previous,
        record
      ]);

      setMessage("Simulation escalation recorded.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  function prepareDispatch() {
    const current = getEmergencyRequests().find(
      item => item.id === selected
    );

    const vehicle = getAmbulance();

    if (!current || current.status !== "Pending") {
      setMessage("Select a pending incident.");
      return;
    }

    if (vehicle.status !== "Available") {
      escalate(current, "NO_AMBULANCE_AVAILABLE");
      return;
    }

    if (offers[current.id]) {
      setMessage("Dispatch proposal already recorded.");
      return;
    }

    setOffers(previous => ({
      ...previous,
      [current.id]: {
        ambulanceId: vehicle.id,
        createdAt: new Date().toISOString()
      }
    }));

    setMessage(
      "Demo dispatch proposal recorded. " +
      "Open Ambulance Operations and accept the emergency."
    );
  }

  function resolveEscalation(id) {
    setEscalations(previous =>
      previous.map(item =>
        item.id === id
          ? {
              ...item,
              status: "Resolved",
              resolvedAt: new Date().toISOString()
            }
          : item
      )
    );
  }

  return (
    <section className="eo-dispatcher-panel">
      <h2>Dispatch & Escalation Management</h2>

      <p>
        Simulation only. No real ambulance is contacted.
        Dispatch proposals require operator acceptance.
      </p>

      <div className="eo-dispatch-controls">
        <label>Select pending incident</label>

        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
        >
          <option value="">Select incident</option>

          {pending.map(item => (
            <option key={item.id} value={item.id}>
              {item.incidentId} - {item.severity}
            </option>
          ))}
        </select>

        <div className="eo-dispatch-vehicle">
          <Ambulance size={24} />
          <strong>{ambulance.vehicleNumber}</strong>
          <span>{ambulance.status}</span>
        </div>

        <button
          type="button"
          disabled={!incident || !!offers[selected]}
          onClick={prepareDispatch}
        >
          Prepare Demo Dispatch
        </button>

        <button
          type="button"
          disabled={!incident}
          onClick={() =>
            escalate(incident, "NO_AMBULANCE_AVAILABLE")
          }
        >
          Request Manual Coordination
        </button>

        {message && <p role="status">{message}</p>}
      </div>

      <h3>Dispatch Proposals</h3>

      {!Object.keys(offers).length && (
        <p>No dispatch proposals recorded.</p>
      )}

      {Object.entries(offers).map(([id, offer]) => {
        const record = overview.emergencies.find(
          item => item.id === id
        );

        return (
          <article className="eo-dispatch-record" key={id}>
            <strong>{record?.incidentId || id}</strong>
            <p>Ambulance: {offer.ambulanceId}</p>
            <p>
              Status: {record?.status === "Pending"
                ? "Awaiting ambulance acceptance"
                : record?.status || "Unknown"}
            </p>
          </article>
        );
      })}

      <h3>Escalation Queue</h3>

      {!escalations.length && (
        <p>No escalations recorded.</p>
      )}

      {escalations.map(item => (
        <article className="eo-dispatch-record" key={item.id}>
          <AlertTriangle size={20} />
          <strong>{item.incidentId}</strong>
          <pre style={{whiteSpace: "pre-wrap"}}>
            {JSON.stringify(item, null, 2)}
          </pre>

          {item.status !== "Resolved" ? (
            <button
              type="button"
              onClick={() => resolveEscalation(item.id)}
            >
              Mark Reviewed / Resolved
            </button>
          ) : (
            <span><CheckCircle size={16} /> Resolved</span>
          )}
        </article>
      ))}
    </section>
  );
}
