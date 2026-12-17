
import { useState, useEffect, useRef } from "react";

import {
  Ambulance,
  Navigation,
  MapPin,
  Clock,
  Route,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import {
  getCurrentLocation,
} from "../services/locationService.js";

import {
  getRoadRoute,
} from "../services/routingService.js";

function RouteBounds({ geometry }) {
  const map = useMap();

  useEffect(() => {
    if (geometry?.length > 1) {
      map.fitBounds(geometry, {
        padding: [30, 30],
      });
    }
  }, [geometry, map]);

  return null;
}

export default function HospitalTransportation({
  emergency,
}) {
  const [location, setLocation] = useState(null);
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const controllerRef = useRef(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const hospital = emergency?.confirmedHospital;
  const destination = hospital?.location;

  if (!hospital) return null;

  const validDestination =
    Number.isFinite(destination?.latitude) &&
    Number.isFinite(destination?.longitude) &&
    Math.abs(destination.latitude) <= 90 &&
    Math.abs(destination.longitude) <= 180;

  async function calculateRoute() {
    controllerRef.current?.abort();

    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError("");
    setRoute(null);
    setLocation(null);

    try {
      if (!validDestination) {
        throw new Error(
          "Hospital coordinates unavailable."
        );
      }

      const currentLocation =
        await getCurrentLocation();

      if (controller.signal.aborted) return;

      setLocation(currentLocation);

      const result = await getRoadRoute(
        currentLocation,
        destination,
        controller.signal
      );

      if (!controller.signal.aborted) {
        setRoute(result);
      }

    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  const navigationUrl = validDestination
    ? "https://www.google.com/maps/dir/?api=1" +
      `&destination=${destination.latitude},${destination.longitude}` +
      "&travelmode=driving"
    : null;

  return (
    <section className="eo-transportation">

      <h2>
        <Ambulance size={25} />
        Hospital Transportation
      </h2>

      <div className="eo-hospital-warning">
        Simulation only. Destination is not
        an officially verified hospital.
        Route estimates do not include live traffic.
        Use fictional test locations.
      </div>

      <div className="eo-transport-destination">

        <MapPin size={24} />

        <div>
          <small>Confirmed Destination</small>
          <h3>{hospital.name}</h3>

          <p>
            Status: {emergency.status}
          </p>
        </div>

      </div>

      {!validDestination && (
        <p role="alert">
          Destination coordinates unavailable.
          Create a new hospital coordination request.
        </p>
      )}

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      <div className="eo-response-actions">

        <button
          type="button"
          className="eo-button primary"
          onClick={calculateRoute}
          disabled={loading || !validDestination}
        >
          <Route size={18} />

          {loading
            ? "Calculating Route..."
            : "Calculate Hospital Route"}
        </button>

        {navigationUrl && (
          <a
            href={navigationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="eo-button secondary"
          >
            <Navigation size={18} />
            Open Google Maps
          </a>
        )}

      </div>

      {route && (
        <div className="eo-hospital-stat-grid">

          <div className="eo-hospital-stat">

            <Route size={24} />

            <span>Estimated Road Distance</span>

            <strong>
              {route.distanceKm.toFixed(2)} km
            </strong>

          </div>

          <div className="eo-hospital-stat">

            <Clock size={24} />

            <span>Estimated Travel Time</span>

            <strong>
              {Math.ceil(route.durationMinutes)} min
            </strong>

            <small>No live traffic information</small>

          </div>

        </div>
      )}

      {location && validDestination && (

        <MapContainer
          center={[
            location.latitude,
            location.longitude,
          ]}
          zoom={13}
          style={{
            height: "380px",
            width: "100%",
            borderRadius: "12px",
            marginTop: "20px",
          }}
        >

          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <CircleMarker
            center={[
              location.latitude,
              location.longitude,
            ]}
            radius={10}
            pathOptions={{
              color: "#2563eb",
              fillOpacity: 1,
            }}
          >
            <Popup>
              Device location at route calculation
            </Popup>
          </CircleMarker>

          <CircleMarker
            center={[
              destination.latitude,
              destination.longitude,
            ]}
            radius={10}
            pathOptions={{
              color: "#dc2626",
              fillOpacity: 1,
            }}
          >
            <Popup>{hospital.name}</Popup>
          </CircleMarker>

          {route?.geometry && (
            <>
              <Polyline
                positions={route.geometry}
                pathOptions={{
                  color: "#2563eb",
                  weight: 5,
                }}
              />

              <RouteBounds
                geometry={route.geometry}
              />
            </>
          )}

        </MapContainer>

      )}

      <p className="eo-discovery-note">
        Route calculation uses a snapshot of the
        device location. Recalculate to refresh it.
        Start transport and confirm arrival using
        the existing Emergency Workflow controls.
      </p>

    </section>
  );
}
