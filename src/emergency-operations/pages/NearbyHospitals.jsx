
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Hospital,
  MapPin,
  Navigation,
  RefreshCw,
  AlertTriangle,
  Clock,
  Route,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import {
  getCurrentLocation,
} from "../services/locationService.js";

import {
  discoverNearbyHospitals,
  getHospitalNavigationUrl,
} from "../services/hospitalDiscoveryService.js";

import {
  getRoadRoute,
  getHospitalTravelEstimates,
} from "../services/routingService.js";

function MapController({ location, route }) {
  const map = useMap();

  useEffect(() => {
    if (route?.geometry?.length) {
      map.fitBounds(route.geometry, {
        padding: [35, 35],
      });
    } else {
      map.setView(
        [location.latitude, location.longitude],
        13
      );
    }
  }, [location, route, map]);

  return null;
}

export default function NearbyHospitals() {
  const [location, setLocation] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [selected, setSelected] = useState(null);
  const [route, setRoute] = useState(null);

  const [radius, setRadius] = useState(10);
  const [loading, setLoading] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const searchRef = useRef(null);
  const routeRef = useRef(null);

  useEffect(() => {
    return () => {
      searchRef.current?.abort();
      routeRef.current?.abort();
    };
  }, []);

  async function findHospitals() {
    searchRef.current?.abort();
    routeRef.current?.abort();

    const controller = new AbortController();
    searchRef.current = controller;

    setLoading(true);
    setError("");
    setWarning("");
    setHospitals([]);
    setSelected(null);
    setRoute(null);
    setSearched(false);

    const timeout = setTimeout(
      () => controller.abort(),
      60000
    );

    try {
      const currentLocation =
        await getCurrentLocation();

      if (controller.signal.aborted) {
        throw new Error("Search cancelled.");
      }

      setLocation(currentLocation);

      const results =
        await discoverNearbyHospitals(
          currentLocation,
          radius,
          controller.signal
        );

      setHospitals(results);
      setSearched(true);

      if (results.length) {
        try {
          const estimates =
            await getHospitalTravelEstimates(
              currentLocation,
              results,
              controller.signal
            );

          const rankedIds = new Set(
            estimates.map((hospital) => hospital.id)
          );

          setHospitals([
            ...estimates,
            ...results.filter(
              (hospital) => !rankedIds.has(hospital.id)
            ),
          ]);
        } catch {
          setWarning(
            "Road estimates unavailable. " +
            "Showing mapped hospital locations instead."
          );
        }
      }
    } catch (err) {
      setError(
        err.name === "AbortError"
          ? "Search timed out. Please retry later."
          : err.message
      );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }

  async function showRoute(hospital) {
    if (!location) return;

    routeRef.current?.abort();

    const controller = new AbortController();
    routeRef.current = controller;

    setSelected(hospital);
    setRoute(null);
    setRouteLoading(true);
    setError("");

    const timeout = setTimeout(
      () => controller.abort(),
      20000
    );

    try {
      const result = await getRoadRoute(
        location,
        hospital,
        controller.signal
      );

      if (routeRef.current === controller) {
        setRoute(result);
      }
    } catch (err) {
      if (routeRef.current === controller) {
        setError(
          err.name === "AbortError"
            ? "Route request timed out."
            : err.message
        );
      }
    } finally {
      clearTimeout(timeout);

      if (routeRef.current === controller) {
        setRouteLoading(false);
      }
    }
  }

  return (
    <section className="eo-hospital-discovery">

      <div className="eo-discovery-header">
        <div>
          <h2>
            <Hospital size={24} />
            Nearby Hospitals & Road Routes
          </h2>

          <p>
            Discover mapped hospitals and calculate
            road travel estimates.
          </p>
        </div>

        <span className="eo-live-label">
          Real map data
        </span>
      </div>

      <div className="eo-discovery-controls">
        <label>
          Search radius

          <select
            value={radius}
            disabled={loading || routeLoading}
            onChange={(event) =>
              setRadius(Number(event.target.value))
            }
          >
            <option value={5}>5 km</option>
            <option value={10}>10 km</option>
            <option value={15}>15 km</option>
            <option value={25}>25 km</option>
          </select>
        </label>

        <button
          className="eo-button primary"
          onClick={findHospitals}
          disabled={loading || routeLoading}
        >
          {loading ? (
            <>
              <RefreshCw size={18} />
              Searching hospitals...
            </>
          ) : (
            <>
              <MapPin size={18} />
              Find Nearby Hospitals
            </>
          )}
        </button>
      </div>

      <p className="eo-discovery-note">
        This prototype sends your device coordinates
        to public mapping and routing services.
        Do not use confidential patient locations.
      </p>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      {warning && (
        <div className="eo-hospital-warning">
          <AlertTriangle size={18} />
          {warning}
        </div>
      )}

      {location && (
        <>
          <div className="eo-location-summary">
            <MapPin size={18} />

            Device location detected.

            Accuracy:{" "}
            {Math.round(location.accuracy)} metres.
          </div>

          <div className="eo-hospital-map">
            <MapContainer
              center={[
                location.latitude,
                location.longitude,
              ]}
              zoom={13}
              style={{
                width: "100%",
                height: "100%",
              }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <MapController
                location={location}
                route={route}
              />

              <CircleMarker
                center={[
                  location.latitude,
                  location.longitude,
                ]}
                radius={10}
                pathOptions={{
                  color: "#2563eb",
                  fillColor: "#2563eb",
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  Current device location
                </Popup>
              </CircleMarker>

              {hospitals.map((hospital) => (
                <CircleMarker
                  key={hospital.id}
                  center={[
                    hospital.latitude,
                    hospital.longitude,
                  ]}
                  radius={
                    selected?.id === hospital.id
                      ? 12
                      : 8
                  }
                  pathOptions={{
                    color:
                      selected?.id === hospital.id
                        ? "#16a34a"
                        : "#dc2626",

                    fillOpacity: 0.85,
                  }}
                >
                  <Popup>
                    <strong>{hospital.name}</strong>

                    <p>
                      Hospital availability unverified
                    </p>

                    <button
                      disabled={routeLoading || loading}
                      onClick={() => showRoute(hospital)}
                    >
                      View Road Route
                    </button>
                  </Popup>
                </CircleMarker>
              ))}

              {route && (
                <Polyline
                  positions={route.geometry}
                  pathOptions={{
                    color: "#2563eb",
                    weight: 6,
                    opacity: 0.85,
                  }}
                />
              )}
            </MapContainer>
          </div>
        </>
      )}

      {routeLoading && (
        <div className="eo-location-summary">
          Calculating road route...
        </div>
      )}

      {selected && route && (
        <div className="eo-selected-route">

          <h3>
            <Route size={22} />
            Route to {selected.name}
          </h3>

          <div className="eo-route-metrics">
            <div>
              <span>Road Distance</span>

              <strong>
                {route.distanceKm.toFixed(2)} km
              </strong>
            </div>

            <div>
              <span>Estimated Travel Time</span>

              <strong>
                {Math.ceil(route.durationMinutes)} min
              </strong>
            </div>
          </div>

          <p>
            Standard driving estimate. Live traffic
            and emergency vehicle priority are not included.
          </p>

          <a
            className="eo-button maps"
            href={getHospitalNavigationUrl(selected)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Navigation size={18} />
            Start Google Maps Navigation
          </a>
        </div>
      )}

      {searched && (
        <h3 className="eo-results-heading">
          {hospitals.length} mapped hospitals found
        </h3>
      )}

      {searched && hospitals.length === 0 && (
        <p>
          No hospitals found in the available map
          data. Try a wider search radius.
        </p>
      )}

      <div className="eo-hospital-grid">
        {hospitals.map((hospital) => (
          <article
            key={hospital.id}
            className={`eo-real-hospital-card ${
              selected?.id === hospital.id
                ? "selected"
                : ""
            }`}
          >
            <div className="eo-hospital-icon">
              <Hospital size={25} />
            </div>

            <h3>{hospital.name}</h3>

            <p>{hospital.address}</p>

            <div className="eo-route-metrics">
              <div>
                <span>Road Distance</span>

                <strong>
                  {hospital.roadDistanceKm != null
                    ? `${hospital.roadDistanceKm.toFixed(2)} km`
                    : "Unavailable"}
                </strong>
              </div>

              <div>
                <span>Estimated Time</span>

                <strong>
                  {hospital.estimatedTravelMinutes != null
                    ? `${Math.ceil(
                        hospital.estimatedTravelMinutes
                      )} min`
                    : "Unavailable"}
                </strong>
              </div>
            </div>

            <p>
              Straight-line distance:{" "}
              {hospital.distanceKm.toFixed(2)} km
            </p>

            <p>
              <Clock size={15} />
              {" "}Live traffic not included
            </p>

            <div className="eo-hospital-warning">
              <AlertTriangle size={16} />

              Emergency capacity and acceptance
              require confirmation.
            </div>

            <p>
              Emergency department:{" "}
              {hospital.emergencyDepartment}
            </p>

            <p>
              Phone: {hospital.phone || "Not listed"}
            </p>

            <button
              className="eo-button secondary"
              disabled={routeLoading || loading}
              onClick={() => showRoute(hospital)}
            >
              <Route size={17} />
              View Road Route
            </button>

            <a
              className="eo-button maps"
              href={getHospitalNavigationUrl(hospital)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Navigation size={17} />
              Get Directions
            </a>
          </article>
        ))}
      </div>

      <p className="eo-discovery-note">
        Map data: OpenStreetMap contributors.
        Routing: OSRM. Travel estimates are calculated
        for up to ten nearby hospitals per search.
        Hospital listings are not verified receiving
        facilities.
      </p>
    </section>
  );
}
