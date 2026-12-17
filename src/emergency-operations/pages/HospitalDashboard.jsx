import HospitalIncomingRequests from "../components/HospitalIncomingRequests.jsx";

import { useState } from "react";

import {
  Hospital,
  BedDouble,
  HeartPulse,
  MapPin,
  ShieldCheck,
  RefreshCw,
  Save,
  Activity,
} from "lucide-react";

import {
  registerHospital,
  getRegisteredHospital,
  updateHospitalResources,
  getHospitalResourceSummary,
  resetHospitalRegistry,
} from "../services/hospitalRegistryService.js";

import {
  getCurrentLocation,
} from "../services/locationService.js";

import {
  HOSPITAL_CAPABILITIES,
} from "../logic/clinicalHospitalMatcher.js";

const initialRegistration = {
  name: "",
  address: "",
  contactNumber: "",
  staffName: "",
  latitude: "",
  longitude: "",
};

const initialResources = {
  updatedBy: "",
  totalEmergencyBeds: "",
  availableEmergencyBeds: "",
  totalICUBeds: "",
  availableICUBeds: "",
  emergencyDepartment: false,
  availability: false,
  capabilities: [],
};

export default function HospitalDashboard() {
  const [hospital, setHospital] =
    useState(getRegisteredHospital);

  const [registration, setRegistration] =
    useState(initialRegistration);

  const [resources, setResources] =
    useState(() => {
      const existing = getRegisteredHospital();

      if (!existing) return initialResources;

      return {
        updatedBy:
          existing.resourceUpdatedBy ||
          existing.staffName,

        totalEmergencyBeds:
          existing.totalEmergencyBeds ?? "",

        availableEmergencyBeds:
          existing.availableEmergencyBeds ?? "",

        totalICUBeds:
          existing.totalICUBeds ?? "",

        availableICUBeds:
          existing.availableICUBeds ?? "",

        emergencyDepartment:
          existing.emergencyDepartment === true,

        availability:
          existing.availability === true,

        capabilities: existing.capabilities || [],
      };
    });

  const [loadingGPS, setLoadingGPS] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const summary =
    getHospitalResourceSummary();

  function updateRegistration(field, value) {
    setRegistration(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateResource(field, value) {
    setResources(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  function showError(err) {
    setError(err.message);
    setMessage("");
  }

  function showSuccess(text) {
    setMessage(text);
    setError("");
  }

  async function captureLocation() {
    setLoadingGPS(true);
    setError("");

    try {
      const location =
        await getCurrentLocation();

      setRegistration(previous => ({
        ...previous,
        latitude: location.latitude,
        longitude: location.longitude,
      }));

      showSuccess(
        "Device location captured. Confirm that this is the hospital location."
      );

    } catch (err) {
      showError(err);

    } finally {
      setLoadingGPS(false);
    }
  }

  function handleRegistration(event) {
    event.preventDefault();

    try {
      if (
        String(registration.latitude).trim() === "" ||
        String(registration.longitude).trim() === ""
      ) {
        throw new Error(
          "Hospital coordinates are required."
        );
      }

      const result = registerHospital({
        name: registration.name,
        address: registration.address,
        contactNumber:
          registration.contactNumber,
        staffName: registration.staffName,

        location: {
          latitude: Number(
            registration.latitude
          ),

          longitude: Number(
            registration.longitude
          ),
        },
      });

      setHospital(result);

      setResources({
        ...initialResources,
        updatedBy: result.staffName,
      });

      showSuccess(
        "Hospital registered in prototype. Verification pending."
      );

    } catch (err) {
      showError(err);
    }
  }

  function toggleCapability(capability) {
    setResources(previous => ({
      ...previous,

      capabilities:
        previous.capabilities.includes(capability)
          ? previous.capabilities.filter(
              item => item !== capability
            )
          : [
              ...previous.capabilities,
              capability,
            ],
    }));
  }

  function handleResourceUpdate(event) {
    event.preventDefault();

    try {
      const result =
        updateHospitalResources(resources);

      setHospital(result);

      showSuccess(
        "Hospital resources updated successfully."
      );

    } catch (err) {
      showError(err);
    }
  }

  function handleReset() {
    if (
      !window.confirm(
        "Reset the local hospital prototype?"
      )
    ) {
      return;
    }

    resetHospitalRegistry();

    setHospital(null);
    setRegistration(initialRegistration);
    setResources(initialResources);

    showSuccess("Hospital prototype reset.");
  }

  return (
    <main className="eo-container">

      <section className="eo-hospital-dashboard">

        <div className="eo-discovery-header">

          <div>
            <h2>
              <Hospital size={27} />
              Hospital Staff Dashboard
            </h2>

            <p>
              Registration, emergency resources
              and hospital availability.
            </p>
          </div>

          <span className="eo-demo-badge">
            Simulation
          </span>

        </div>

        <div className="eo-hospital-warning">

          <ShieldCheck size={20} />

          Local prototype only. Use fictional
          hospital and staff details.
          Registration does not establish
          official hospital verification.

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

        {!hospital ? (

          <form
            className="eo-hospital-form"
            onSubmit={handleRegistration}
          >

            <h3>Hospital Registration</h3>

            <div className="eo-assessment-grid">

              {[
                ["name", "Hospital Name"],
                ["address", "Hospital Address"],
                ["contactNumber", "Contact Number"],
                ["staffName", "Staff Name"],
              ].map(([field, label]) => (

                <label key={field}>

                  {label}

                  <input
                    value={registration[field]}
                    onChange={event =>
                      updateRegistration(
                        field,
                        event.target.value
                      )
                    }
                    required
                  />

                </label>

              ))}

              <label>
                Latitude

                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={registration.latitude}
                  onChange={event =>
                    updateRegistration(
                      "latitude",
                      event.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                Longitude

                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={registration.longitude}
                  onChange={event =>
                    updateRegistration(
                      "longitude",
                      event.target.value
                    )
                  }
                  required
                />
              </label>

            </div>

            <div className="eo-registration-actions">

              <button
                type="button"
                className="eo-button secondary"
                onClick={captureLocation}
                disabled={loadingGPS}
              >
                <MapPin size={18} />

                {loadingGPS
                  ? "Capturing location..."
                  : "Use Device Location"}
              </button>

              <button
                type="submit"
                className="eo-button primary"
              >
                <Hospital size={18} />
                Register Hospital
              </button>

            </div>

          </form>

        ) : (

          <>

            <div className="eo-hospital-profile">

              <Hospital size={32} />

              <div>

                <h3>{hospital.name}</h3>

                <p>{hospital.address}</p>

                <small>
                  Verification: {
                    hospital.verificationStatus
                  }
                </small>

              </div>

            </div>

            <div className="eo-hospital-stat-grid">

              <div className="eo-hospital-stat">

                <BedDouble size={24} />

                <span>Emergency Beds Available</span>

                <strong>
                  {hospital.availableEmergencyBeds ?? "—"}
                  {" / "}
                  {hospital.totalEmergencyBeds ?? "—"}
                </strong>

                <small>
                  Occupancy: {
                    summary?.emergencyOccupancy != null
                      ? `${summary.emergencyOccupancy}%`
                      : "Unknown"
                  }
                </small>

              </div>

              <div className="eo-hospital-stat">

                <HeartPulse size={24} />

                <span>ICU Beds Available</span>

                <strong>
                  {hospital.availableICUBeds ?? "—"}
                  {" / "}
                  {hospital.totalICUBeds ?? "—"}
                </strong>

                <small>
                  Occupancy: {
                    summary?.icuOccupancy != null
                      ? `${summary.icuOccupancy}%`
                      : "Unknown"
                  }
                </small>

              </div>

              <div className="eo-hospital-stat">

                <Activity size={24} />

                <span>Emergency Department</span>

                <strong>
                  {hospital.emergencyDepartment === true
                    ? "Operational"
                    : hospital.emergencyDepartment === false
                      ? "Closed"
                      : "Unknown"}
                </strong>

              </div>

              <div className="eo-hospital-stat">

                <ShieldCheck size={24} />

                <span>Reported Availability</span>

                <strong>
                  {hospital.availability === true
                    ? "Available"
                    : hospital.availability === false
                      ? "Unavailable"
                      : "Unknown"}
                </strong>

                <small>Not independently verified</small>

              </div>

            </div>

            <form
              className="eo-hospital-form"
              onSubmit={handleResourceUpdate}
            >

              <h3>Update Hospital Resources</h3>

              <div className="eo-assessment-grid">

                <label>
                  Updated By

                  <input
                    value={resources.updatedBy}
                    onChange={event =>
                      updateResource(
                        "updatedBy",
                        event.target.value
                      )
                    }
                    required
                  />
                </label>

                {[
                  [
                    "totalEmergencyBeds",
                    "Total Emergency Beds",
                  ],
                  [
                    "availableEmergencyBeds",
                    "Available Emergency Beds",
                  ],
                  [
                    "totalICUBeds",
                    "Total ICU Beds",
                  ],
                  [
                    "availableICUBeds",
                    "Available ICU Beds",
                  ],
                ].map(([field, label]) => (

                  <label key={field}>

                    {label}

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={resources[field]}
                      onChange={event =>
                        updateResource(
                          field,
                          event.target.value
                        )
                      }
                      required
                    />

                  </label>

                ))}

              </div>

              <h3>Hospital Capabilities</h3>

              <div className="eo-capability-grid">

                {HOSPITAL_CAPABILITIES.map(
                  capability => (

                    <label
                      className="eo-capability-option"
                      key={capability}
                    >

                      <input
                        type="checkbox"
                        checked={
                          resources.capabilities.includes(
                            capability
                          )
                        }
                        onChange={() =>
                          toggleCapability(capability)
                        }
                      />

                      {capability}

                    </label>

                  )
                )}

              </div>

              <h3>Emergency Availability</h3>

              <label className="eo-capability-option">

                <input
                  type="checkbox"
                  checked={
                    resources.emergencyDepartment
                  }
                  onChange={event => {
                    const checked =
                      event.target.checked;

                    setResources(previous => ({
                      ...previous,
                      emergencyDepartment: checked,

                      availability: checked
                        ? previous.availability
                        : false,
                    }));
                  }}
                />

                Emergency Department Operational

              </label>

              <label className="eo-capability-option">

                <input
                  type="checkbox"
                  checked={resources.availability}
                  disabled={
                    !resources.emergencyDepartment
                  }
                  onChange={event =>
                    updateResource(
                      "availability",
                      event.target.checked
                    )
                  }
                />

                Available for Emergency Coordination

              </label>

              <div className="eo-registration-actions">

                <button
                  type="submit"
                  className="eo-button primary"
                >
                  <Save size={18} />
                  Save Resource Updates
                </button>

                <button
                  type="button"
                  className="eo-button secondary"
                  onClick={handleReset}
                >
                  <RefreshCw size={18} />
                  Reset Prototype
                </button>

              </div>

            </form>

            <div className="eo-registration-details">

              <div>
                <span>Hospital ID</span>
                <strong>{hospital.id}</strong>
              </div>

              <div>
                <span>Contact</span>
                <strong>{hospital.contactNumber}</strong>
              </div>

              <div>
                <span>Coordinates</span>

                <strong>
                  {hospital.latitude.toFixed(5)},
                  {" "}
                  {hospital.longitude.toFixed(5)}
                </strong>
              </div>

              <div>
                <span>Last Resource Update</span>

                <strong>
                  {hospital.resourceUpdatedAt
                    ? new Date(
                        hospital.resourceUpdatedAt
                      ).toLocaleString()
                    : "Not updated"}
                </strong>
              </div>

            </div>

            <HospitalIncomingRequests hospital={hospital} />

          </>

        )}

      </section>

    </main>
  );
}
