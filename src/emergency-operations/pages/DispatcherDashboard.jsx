import { VoiceQueue } from "../../components/VoiceVerification";
import DispatcherControls from "../components/DispatcherControls.jsx";
import DispatcherIncidentMonitor from "../components/DispatcherIncidentMonitor.jsx";

import { useState, useEffect } from "react";

import {
  Radio,
  Ambulance,
  Hospital,
  AlertTriangle,
  Activity,
  Clock,
  CheckCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  getDispatcherOverview,
} from "../services/dispatcherService.js";

export default function DispatcherDashboard() {
  const [overview, setOverview] =
    useState(getDispatcherOverview);

  const [filter, setFilter] =
    useState("All");

  function refresh() {
    setOverview(getDispatcherOverview());
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setOverview(getDispatcherOverview());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const stats = overview.statistics;

  const cards = [
    {
      label: "Total Emergencies",
      value: stats.totalEmergencies,
      icon: Activity,
      color: "#2563eb",
    },
    {
      label: "Pending Emergencies",
      value: stats.pendingEmergencies,
      icon: Clock,
      color: "#d97706",
    },
    {
      label: "Active Responses",
      value: stats.activeEmergencies,
      icon: Radio,
      color: "#7c3aed",
    },
    {
      label: "Critical Emergencies",
      value: stats.criticalEmergencies,
      icon: AlertTriangle,
      color: "#dc2626",
    },
    {
      label: "Available Demo Ambulances",
      value: stats.availableDemoAmbulances,
      icon: Ambulance,
      color: "#16a34a",
    },
    {
      label: "Completed Responses",
      value: stats.completedEmergencies,
      icon: CheckCircle,
      color: "#059669",
    },
    {
      label: "Registered Demo Hospitals",
      value: stats.registeredHospitalCount,
      icon: Hospital,
      color: "#0891b2",
    },
    {
      label: "Pending Hospital Requests",
      value: stats.pendingHospitalRequests,
      icon: Clock,
      color: "#ea580c",
    },
  ];

  const visibleEmergencies =
    filter === "All"
      ? overview.emergencies
      : filter === "Active"
      ? overview.active
      : filter === "Critical"
      ? overview.critical
      : overview.emergencies.filter(
          item => item.status === filter
        );

  return (
    <section className="eo-dispatcher">

      <header className="eo-dispatcher-header">

        <div>
          <span>LIFELINK AI — COMMAND CENTER</span>

          <h1>
            <Radio size={32} />
            Emergency Control Room
          </h1>

          <p>
            Centralized emergency response monitoring
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="eo-button secondary"
        >
          <RefreshCw size={18} />
          Refresh
        </button>

      </header>

      <div className="eo-hospital-warning">
        <ShieldCheck size={20} />

        Simulation only. This dashboard monitors
        local prototype records, not an actual
        emergency dispatch network.
      </div>

      <VoiceQueue />

      <div className="eo-dispatcher-stats">

        {cards.map(card => {
          const Icon = card.icon;

          return (
            <article
              className="eo-dispatcher-stat"
              key={card.label}
            >

              <Icon
                size={26}
                color={card.color}
              />

              <span>{card.label}</span>

              <strong>{card.value}</strong>

            </article>
          );
        })}

      </div>

      <section className="eo-dispatcher-panel">

        <div className="eo-dispatcher-panel-header">

          <h2>
            <Activity size={24} />
            Emergency Incident Monitor
          </h2>

          <select
            value={filter}
            onChange={event =>
              setFilter(event.target.value)
            }
          >
            <option>All</option>
            <option>Pending</option>
            <option>Active</option>
            <option>Critical</option>
            <option>Completed</option>
          </select>

        </div>

        {visibleEmergencies.length === 0 && (
          <p>No matching emergencies.</p>
        )}

        <div className="eo-dispatcher-table-wrapper">

          <table className="eo-dispatcher-table">

            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Emergency</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Ambulance</th>
                <th>Hospital</th>
              </tr>
            </thead>

            <tbody>

              {visibleEmergencies.map(item => (

                <tr key={item.id}>

                  <td>{item.incidentId}</td>

                  <td>{item.emergencyType}</td>

                  <td>
                    {item.assessment?.clinicalPriority ||
                      item.severity ||
                      "Unknown"}
                  </td>

                  <td>{item.status}</td>

                  <td>
                    {item.ambulanceId || "Unassigned"}
                  </td>

                  <td>
                    {item.confirmedHospital?.name ||
                      "Not confirmed"}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

      <DispatcherIncidentMonitor overview={overview} />

      <DispatcherControls overview={overview} />

<div className="eo-dispatcher-resources">

        <section className="eo-dispatcher-panel">

          <h2>
            <Ambulance size={24} />
            Ambulance Monitoring
          </h2>

          <p>
            Vehicle: {overview.ambulance.vehicleNumber}
          </p>

          <p>
            Status: {overview.ambulance.status}
          </p>

          <p>
            Completed Trips: {
              overview.ambulance.completedTrips || 0
            }
          </p>

          <hr />

          <h3>Registered Ambulance</h3>

          {overview.registeredAmbulance ? (
            <>
              <p>
                Vehicle: {
                  overview.registeredAmbulance.vehicleNumber
                }
              </p>

              <p>
                Status: {
                  overview.registeredAmbulance.status
                }
              </p>

              <p>
                Verification: {
                  overview.registeredAmbulance.verificationStatus
                }
              </p>

              <small>
                Separate prototype registration.
                Not a verified dispatchable vehicle.
              </small>
            </>
          ) : (
            <p>No additional ambulance registered.</p>
          )}

        </section>

        <section className="eo-dispatcher-panel">

          <h2>
            <Hospital size={24} />
            Hospital Monitoring
          </h2>

          {overview.hospital ? (
            <>
              <h3>{overview.hospital.name}</h3>

              <p>
                Available Emergency Beds: {
                  overview.hospital.availableEmergencyBeds
                  ?? "Unknown"
                }
              </p>

              <p>
                Available ICU Beds: {
                  overview.hospital.availableICUBeds
                  ?? "Unknown"
                }
              </p>

              <p>
                Verification: {
                  overview.hospital.verificationStatus
                }
              </p>

              <small>
                Self-reported simulated resources.
              </small>
            </>
          ) : (
            <p>No hospital registered.</p>
          )}

        </section>

      </div>

      <footer className="eo-dispatcher-footer">

        <span>
          Last refreshed: {
            new Date(
              overview.generatedAt
            ).toLocaleTimeString()
          }
        </span>

        <span>
          Local session updates every second
        </span>

      </footer>

    </section>
  );
}
