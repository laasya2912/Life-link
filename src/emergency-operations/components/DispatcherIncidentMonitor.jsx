import { useState } from "react";

import {
  Activity,
  MapPin,
  Ambulance,
  Hospital,
  Clock,
  HeartPulse,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import GoldenHourTracker from "./GoldenHourTracker.jsx";

function validLocation(location) {
  return (
    Number.isFinite(location?.latitude) &&
    Number.isFinite(location?.longitude) &&
    Math.abs(location.latitude) <= 90 &&
    Math.abs(location.longitude) <= 180
  );
}

export default function DispatcherIncidentMonitor({
  overview,
}) {
  const [selectedId, setSelectedId] = useState("");

  const emergencies = overview?.emergencies || [];

  const incident =
    emergencies.find(item => item.id === selectedId) ||
    emergencies[0];

  if (!incident) {
    return (
      <section className="eo-dispatcher-panel">
        <h2>Emergency Incident Details</h2>
        <p>No emergency records available.</p>
      </section>
    );
  }

  const accidentLocation = incident.location;

  const hospitalLocation =
    incident.confirmedHospital?.location;

  const assignedAmbulance =
    overview.ambulance?.id === incident.ambulanceId
      ? overview.ambulance
      : null;

  const ambulanceLocation =
    assignedAmbulance?.location;

  const assessment = incident.assessment;

  return (
    <section className="eo-dispatcher-panel">

      <div className="eo-dispatcher-panel-header">

        <h2>
          <Activity size={24} />
          Emergency Incident Details
        </h2>

        <select
          value={incident.id}
          onChange={event =>
            setSelectedId(event.target.value)
          }
        >
          {emergencies.map(item => (
            <option key={item.id} value={item.id}>
              {item.incidentId} - {item.status}
            </option>
          ))}
        </select>

      </div>

      <div className="eo-hospital-warning">
        Simulation only. Map markers represent
        recorded prototype locations, not a verified
        live emergency response network.
      </div>

      <div className="eo-incident-detail-grid">

        <article className="eo-incident-detail-card">
          <Activity size={24} />
          <span>Incident ID</span>
          <strong>{incident.incidentId}</strong>
        </article>

        <article className="eo-incident-detail-card">
          <HeartPulse size={24} />
          <span>Emergency Priority</span>
          <strong>
            {assessment?.clinicalPriority ||
              incident.severity ||
              "Unknown"}
          </strong>
        </article>

        <article className="eo-incident-detail-card">
          <Clock size={24} />
          <span>Current Status</span>
          <strong>{incident.status}</strong>
        </article>

        <article className="eo-incident-detail-card">
          <Ambulance size={24} />
          <span>Assigned Ambulance</span>
          <strong>
            {incident.ambulanceId || "Unassigned"}
          </strong>
        </article>

        <article className="eo-incident-detail-card">
          <Hospital size={24} />
          <span>Confirmed Hospital</span>
          <strong>
            {incident.confirmedHospital?.name ||
              "Not confirmed"}
          </strong>
        </article>

        <article className="eo-incident-detail-card">
          <MapPin size={24} />
          <span>Incident Location</span>
          <strong>
            {incident.locationLabel || "Unknown"}
          </strong>
        </article>

      </div>

      <h3>Emergency Location Map</h3>

      {validLocation(accidentLocation) ? (

        <MapContainer
          key={incident.id}
          center={[
            accidentLocation.latitude,
            accidentLocation.longitude,
          ]}
          zoom={13}
          style={{
            height: "400px",
            width: "100%",
            borderRadius: "12px",
          }}
        >

          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <CircleMarker
            center={[
              accidentLocation.latitude,
              accidentLocation.longitude,
            ]}
            radius={11}
            pathOptions={{
              color: "#dc2626",
              fillColor: "#dc2626",
              fillOpacity: 0.9,
            }}
          >
            <Popup>
              <strong>Emergency Location</strong>
              <p>{incident.incidentId}</p>
              <p>{incident.emergencyType}</p>
            </Popup>
          </CircleMarker>

          {validLocation(ambulanceLocation) && (
            <CircleMarker
              center={[
                ambulanceLocation.latitude,
                ambulanceLocation.longitude,
              ]}
              radius={10}
              pathOptions={{
                color: "#2563eb",
                fillColor: "#2563eb",
                fillOpacity: 0.9,
              }}
            >
              <Popup>
                <strong>Demo Ambulance</strong>
                <p>{assignedAmbulance.vehicleNumber}</p>
                <p>Recorded demo position</p>
              </Popup>
            </CircleMarker>
          )}

          {validLocation(hospitalLocation) && (
            <CircleMarker
              center={[
                hospitalLocation.latitude,
                hospitalLocation.longitude,
              ]}
              radius={10}
              pathOptions={{
                color: "#16a34a",
                fillColor: "#16a34a",
                fillOpacity: 0.9,
              }}
            >
              <Popup>
                <strong>Confirmed Demo Hospital</strong>
                <p>{incident.confirmedHospital.name}</p>
              </Popup>
            </CircleMarker>
          )}

        </MapContainer>

      ) : (
        <p>Incident coordinates unavailable.</p>
      )}

      <div className="eo-map-legend">
        <span>
          <i style={{ background: "#dc2626" }} />
          Emergency
        </span>

        <span>
          <i style={{ background: "#2563eb" }} />
          Recorded ambulance position
        </span>

        <span>
          <i style={{ background: "#16a34a" }} />
          Confirmed hospital
        </span>
      </div>

      <GoldenHourTracker
        key={incident.id}
        emergency={incident}
      />

      <div className="eo-dispatcher-panel">

        <h2>
          <HeartPulse size={24} />
          Patient Assessment Summary
        </h2>

        {assessment ? (
          <div className="eo-incident-detail-grid">

            {[
              ["Patient", assessment.patientName],
              ["Consciousness", assessment.consciousness],
              ["Breathing", assessment.breathing],
              ["Bleeding", assessment.bleeding],
              ["Heart Rate", assessment.vitals?.heartRate],
              ["SpO2", assessment.vitals?.spo2],
              ["Clinical Priority", assessment.clinicalPriority],
              ["Assessed By", assessment.assessorName],
            ].map(([label, value]) => (
              <article
                className="eo-incident-detail-card"
                key={label}
              >
                <span>{label}</span>
                <strong>{value ?? "Not recorded"}</strong>
              </article>
            ))}

          </div>
        ) : (
          <p>Patient assessment not yet recorded.</p>
        )}

      </div>

      <div className="eo-dispatcher-panel">

        <h2>
          <Clock size={24} />
          Emergency Response Timeline
        </h2>

        {(incident.timeline || []).length === 0 && (
          <p>No response milestones recorded yet.</p>
        )}

        {(incident.timeline || []).map((event, index) => (
          <div
            className="eo-dispatcher-timeline-event"
            key={index}
          >
            <span className="eo-timeline-dot" />

            <div>
              <strong>{event.status}</strong>

              <p>
                {new Date(
                  event.timestamp
                ).toLocaleString()}
              </p>
            </div>
          </div>
        ))}

      </div>

    </section>
  );
}
