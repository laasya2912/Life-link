import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Marker,
  Popup
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

const hospitalIcon = L.divIcon({
  className: "hospital-marker",
  html: "🏥",
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

function MapView({
  latitude,
  longitude,
  hospitals = [],
  recommendedHospital = null,
  locationLabel = "Accident Location"
}) {
  return (
    <div className="map-container">
      <MapContainer
        center={[latitude, longitude]}
        zoom={14}
        scrollWheelZoom={false}
        style={{ height: "350px", width: "100%" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Accident Location */}
        <CircleMarker
          center={[latitude, longitude]}
          radius={12}
        >
          <Popup>
            <strong>{locationLabel}</strong>
            <br />
            Latitude: {latitude}
            <br />
            Longitude: {longitude}
          </Popup>
        </CircleMarker>

        {/* Hospital Locations */}
        {hospitals.map((hospital) => {
          if (
            hospital.latitude === undefined ||
            hospital.longitude === undefined
          ) {
            return null;
          }

          const isRecommended =
            recommendedHospital?.id === hospital.id;

          return (
            <Marker
              key={hospital.id}
              position={[
                hospital.latitude,
                hospital.longitude
              ]}
              icon={hospitalIcon}
            >
              <Popup>
                <strong>
                  {isRecommended
                    ? "⭐ Recommended Hospital"
                    : "🏥 Hospital"}
                </strong>

                <br />

                {hospital.name}

                <br />

                Distance:{" "}
                {hospital.distance !== undefined
                  ? `${hospital.distance} km`
                  : "Calculating..."}

                <br />

                Trauma Level: {hospital.traumaLevel}

                <br />

                Availability:{" "}
                {hospital.availability
                  ? "Available"
                  : "Unavailable"}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

export default MapView;