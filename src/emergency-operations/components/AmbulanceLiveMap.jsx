
import { useEffect, useState } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  useMap,
} from "react-leaflet";

import {
  Ambulance,
  MapPin,
  Radio,
} from "lucide-react";

import {
  isLocationFresh,
} from "../services/locationService.js";

import "leaflet/dist/leaflet.css";

function FollowLocation({ location, follow }) {
  const map = useMap();

  useEffect(() => {
    if (follow) {
      map.panTo([
        location.latitude,
        location.longitude,
      ]);
    }
  }, [
    location.latitude,
    location.longitude,
    follow,
    map,
  ]);

  return null;
}

export default function AmbulanceLiveMap({
  ambulance,
  tracking,
}) {
  const [follow, setFollow] = useState(true);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () => clearInterval(timer);
  }, []);

  const location = ambulance?.location;

  const fresh = isLocationFresh(
    location,
    60,
    now
  );

  if (!location) {
    return (
      <div className="eo-live-map-empty">
        <MapPin size={30} />

        <h3>Waiting for ambulance GPS</h3>

        <p>
          Start GPS tracking to display
          your device location.
        </p>
      </div>
    );
  }

  const position = [
    location.latitude,
    location.longitude,
  ];

  const active = tracking && fresh;

  const markerColor = active
    ? "#16a34a"
    : "#64748b";

  return (
    <section className="eo-live-ambulance">

      <div className="eo-discovery-header">
        <div>
          <h2>
            <Ambulance size={24} />
            Ambulance Live Location
          </h2>

          <p>
            Actual device position for
            prototype testing.
          </p>
        </div>

        <span className="eo-live-label">
          {active
            ? "GPS Active"
            : "Last Known Location"}
        </span>
      </div>

      <div className="eo-registration-details">
        <div>
          <span>Vehicle</span>
          <strong>{ambulance.vehicleNumber}</strong>
        </div>

        <div>
          <span>Availability</span>
          <strong>{ambulance.status}</strong>
        </div>

        <div>
          <span>GPS Accuracy</span>

          <strong>
            {Number.isFinite(location.accuracy)
              ? `${Math.round(location.accuracy)} m`
              : "Unknown"}
          </strong>
        </div>

        <div>
          <span>Last GPS Update</span>

          <strong>
            {new Date(
              location.capturedAt
            ).toLocaleTimeString()}
          </strong>
        </div>
      </div>

      {!active && (
        <div className="eo-hospital-warning">
          GPS is stopped or outdated.
          This marker is not a current live position.
        </div>
      )}

      <label className="eo-follow-location">
        <input
          type="checkbox"
          checked={follow}
          onChange={(event) =>
            setFollow(event.target.checked)
          }
        />

        Automatically follow ambulance location
      </label>

      <div className="eo-hospital-map">
        <MapContainer
          center={position}
          zoom={16}
          style={{
            width: "100%",
            height: "100%",
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FollowLocation
            location={location}
            follow={follow}
          />

          {Number.isFinite(location.accuracy) &&
            location.accuracy >= 0 && (
              <Circle
                center={position}
                radius={location.accuracy}
                pathOptions={{
                  color: markerColor,
                  fillColor: markerColor,
                  fillOpacity: 0.12,
                  weight: 1,
                }}
              />
            )}

          <CircleMarker
            center={position}
            radius={11}
            pathOptions={{
              color: "#ffffff",
              fillColor: markerColor,
              fillOpacity: 1,
              weight: 3,
            }}
          >
            <Popup>
              <strong>
                {ambulance.vehicleNumber}
              </strong>

              <p>Status: {ambulance.status}</p>

              <p>
                {active
                  ? "Current device location"
                  : "Last known device location"}
              </p>

              <p>Prototype ambulance</p>
            </Popup>
          </CircleMarker>

        </MapContainer>
      </div>

      <p className="eo-discovery-note">
        <Radio size={14} />
        {" "}Foreground device GPS only.
        Location is not yet shared with
        citizens, hospitals or dispatchers.
      </p>

    </section>
  );
}
