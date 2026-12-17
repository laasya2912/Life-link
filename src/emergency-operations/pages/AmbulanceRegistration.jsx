import AmbulanceLiveMap from "../components/AmbulanceLiveMap.jsx";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Ambulance,
  MapPin,
  Radio,
  ShieldCheck,
} from "lucide-react";

import {
  registerAmbulance,
  getRegisteredAmbulance,
  updateRegisteredLocation,
  setRegisteredAvailability,
} from "../services/ambulanceRegistryService.js";

import {
  startLocationTracking,
  isLocationFresh,
} from "../services/locationService.js";

export default function AmbulanceRegistration() {
  const [form, setForm] = useState({
    vehicleNumber: "",
    driverName: "",
    paramedicName: "",
    type: "Basic Life Support",
  });

  const [ambulance, setAmbulance] = useState(
    getRegisteredAmbulance
  );

  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now());

  const stopTrackingRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () => {
      clearInterval(timer);
      stopTrackingRef.current?.();

      if (getRegisteredAmbulance()) {
        setRegisteredAvailability("Offline");
      }
    };
  }, []);

  const fresh = isLocationFresh(
    ambulance?.location,
    60,
    now
  );

  useEffect(() => {
    if (
      ambulance?.status === "Available" &&
      !fresh
    ) {
      setAmbulance(
        setRegisteredAvailability("Offline")
      );

      setMessage(
        "GPS outdated. Ambulance marked offline."
      );
    }
  }, [fresh, ambulance?.status]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleRegister(event) {
    event.preventDefault();

    try {
      setAmbulance(registerAmbulance(form));

      setMessage(
        "Prototype registration successful. " +
        "Official verification pending."
      );

      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  function startTracking() {
    if (stopTrackingRef.current) return;

    try {
      setError("");
      setTracking(true);

      setMessage("Waiting for device GPS...");

      stopTrackingRef.current =
        startLocationTracking(
          (location) => {
            try {
              setAmbulance(
                updateRegisteredLocation(location)
              );

              setNow(Date.now());
              setMessage("Device GPS updated.");
              setError("");
            } catch (err) {
              setError(err.message);
            }
          },

          (err) => {
            stopTrackingRef.current?.();
            stopTrackingRef.current = null;

            setTracking(false);
            setError(err.message);

            setAmbulance(
              setRegisteredAvailability("Offline")
            );
          }
        );
    } catch (err) {
      setTracking(false);
      setError(err.message);
    }
  }

  function stopTracking() {
    stopTrackingRef.current?.();
    stopTrackingRef.current = null;

    setTracking(false);

    setAmbulance(
      setRegisteredAvailability("Offline")
    );

    setMessage(
      "GPS stopped. Ambulance marked offline."
    );
  }

  function changeAvailability(status) {
    try {
      if (status === "Available" && !tracking) {
        throw new Error("Start GPS tracking first.");
      }

      setAmbulance(
        setRegisteredAvailability(status)
      );

      setError("");
      setMessage(`Ambulance marked ${status}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="eo-hospital-discovery">

      <div className="eo-discovery-header">
        <div>
          <h2>
            <Ambulance size={25} />
            Ambulance Registration
          </h2>

          <p>
            Register a test ambulance and enable
            actual device location tracking.
          </p>
        </div>

        <span className="eo-demo-badge">
          Prototype Registration
        </span>
      </div>

      {error && (
        <div className="eo-message error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="eo-message success">
          {message}
        </div>
      )}

      {!ambulance ? (
        <form
          className="eo-registration-form"
          onSubmit={handleRegister}
        >
          <label>
            Vehicle Registration Number

            <input
              name="vehicleNumber"
              value={form.vehicleNumber}
              onChange={handleChange}
              placeholder="Enter test vehicle number"
              required
            />
          </label>

          <label>
            Driver Name

            <input
              name="driverName"
              value={form.driverName}
              onChange={handleChange}
              placeholder="Enter test driver name"
              required
            />
          </label>

          <label>
            Paramedic Name

            <input
              name="paramedicName"
              value={form.paramedicName}
              onChange={handleChange}
              placeholder="Enter test paramedic name"
              required
            />
          </label>

          <label>
            Ambulance Type

            <select
              name="type"
              value={form.type}
              onChange={handleChange}
            >
              <option>Basic Life Support</option>
              <option>Advanced Life Support</option>
              <option>Patient Transport</option>
            </select>
          </label>

          <button
            className="eo-button primary"
            type="submit"
          >
            <Ambulance size={18} />
            Register Ambulance
          </button>
        </form>
      ) : (
        <>
          <div className="eo-registration-details">
            <div>
              <span>Vehicle Number</span>
              <strong>{ambulance.vehicleNumber}</strong>
            </div>

            <div>
              <span>Driver</span>
              <strong>{ambulance.driverName}</strong>
            </div>

            <div>
              <span>Paramedic</span>
              <strong>{ambulance.paramedicName}</strong>
            </div>

            <div>
              <span>Ambulance Type</span>
              <strong>{ambulance.type}</strong>
            </div>

            <div>
              <span>Local Availability</span>
              <strong>{ambulance.status}</strong>
            </div>

            <div>
              <span>Verification</span>
              <strong>Pending</strong>
            </div>
          </div>

          <div className="eo-hospital-warning">
            <ShieldCheck size={20} />

            This registration is not officially verified.
            It cannot receive real emergency assignments.
          </div>

          <AmbulanceLiveMap
  ambulance={ambulance}
  tracking={tracking}
/>

            <h3>
              <Radio size={20} />
              Device GPS Tracking
            </h3>

            <p>
              Tracking: {tracking ? "Enabled" : "Stopped"}
            </p>

            <p>
              Location: {
                fresh ? "Fresh" : "Unavailable or outdated"
              }
            </p>

            {ambulance.location && (
              <div className="eo-registration-details">
                <div>
                  <span>Latitude</span>

                  <strong>
                    {ambulance.location.latitude.toFixed(6)}
                  </strong>
                </div>

                <div>
                  <span>Longitude</span>

                  <strong>
                    {ambulance.location.longitude.toFixed(6)}
                  </strong>
                </div>

                <div>
                  <span>GPS Accuracy</span>

                  <strong>
                    {Math.round(
                      ambulance.location.accuracy
                    )} m
                  </strong>
                </div>

                <div>
                  <span>Last Updated</span>

                  <strong>
                    {new Date(
                      ambulance.location.capturedAt
                    ).toLocaleTimeString()}
                  </strong>
                </div>
              </div>
            )}

            <div className="eo-registration-actions">

              <button
                className="eo-button primary"
                disabled={tracking}
                onClick={startTracking}
              >
                <MapPin size={18} />
                Start GPS Tracking
              </button>

              <button
                className="eo-button secondary"
                disabled={!tracking}
                onClick={stopTracking}
              >
                Stop Tracking
              </button>

              <button
                className="eo-button primary"
                disabled={
                  !tracking ||
                  !fresh ||
                  ambulance.status === "Available"
                }
                onClick={() =>
                  changeAvailability("Available")
                }
              >
                Go Available (Test)
              </button>

              <button
                className="eo-button secondary"
                disabled={ambulance.status === "Offline"}
                onClick={() =>
                  changeAvailability("Offline")
                }
              >
                Go Offline
              </button>
            </div>
          </div>
        </>
      )}

      <p className="eo-discovery-note">
        Registration is stored in memory for this session.
        GPS is obtained from your actual device.
        No location is transmitted to a fleet backend yet.
      </p>
    </section>
  );
}
