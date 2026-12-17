import { useState } from "react";

import {
  Siren,
  MapPin,
  Navigation,
  Users,
  Camera,
  AlertTriangle,
  CheckCircle,
  Phone,
  ArrowRight
} from "lucide-react";

import "./Bystander.css";

function Bystander() {
  const [form, setForm] = useState({
    emergencyType: "Road Accident",
    location: "",
    victims: "1",
    description: "",
    phone: ""
  });

  const [gps, setGps] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [reportId, setReportId] = useState("");

  function updateField(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  /* GPS LOCATION CAPTURE */

  function getLocation() {
    setMessage("");

    if (!navigator.geolocation) {
      setMessage("Geolocation is not supported.");
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGps({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });

        setLoading(false);
      },

      () => {
        setMessage(
          "Unable to access GPS. Enter location manually."
        );

        setLoading(false);
      },

      {
        enableHighAccuracy: true,
        timeout: 10000
      }
    );
  }

  /* PHOTO SELECTION */

  function handlePhoto(e) {
    const file = e.target.files[0];

    setMessage("");

    if (!file) {
      setPhoto(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      e.target.value = "";
      setPhoto(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image size must be below 5 MB.");
      e.target.value = "";
      setPhoto(null);
      return;
    }

    setPhoto(file);
  }

  /* DEMO REPORT SUBMISSION */

  function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    if (!gps && !form.location.trim()) {
      setMessage("Please provide the incident location.");
      return;
    }

    const id = `LL-BY-${Date.now()
      .toString()
      .slice(-8)}`;

    setReportId(id);
    setSubmitted(true);
  }

  function resetReport() {
    setForm({
      emergencyType: "Road Accident",
      location: "",
      victims: "1",
      description: "",
      phone: ""
    });

    setGps(null);
    setPhoto(null);
    setMessage("");
    setSubmitted(false);
    setReportId("");
  }

  return (
    <div className="ll-bystander-page">

      {/* HEADER */}

      <section className="ll-bystander-hero">

        <div className="ll-bystander-hero-icon">
          <Siren size={42} />
        </div>

        <div>
          <span>COMMUNITY EMERGENCY ASSISTANCE</span>

          <h1>Bystander Emergency Portal</h1>

          <p>
            Report an emergency and help initiate
            an emergency response.
          </p>
        </div>

      </section>

      {/* DEMO NOTICE */}

      <div className="ll-bystander-warning">

        <AlertTriangle size={23} />

        <p>
          This is a prototype. No real emergency services
          will be contacted. For real emergencies, contact
          emergency services directly.
        </p>

      </div>

      {submitted ? (

        /* CONFIRMATION */

        <section className="ll-report-success">

          <CheckCircle size={65} />

          <h2>Demo Report Created</h2>

          <p>
            Your emergency report has been created
            for this frontend demonstration.
          </p>

          <div className="ll-report-details">

            <span>Report ID</span>
            <strong>{reportId}</strong>

            <span>Emergency Type</span>
            <strong>{form.emergencyType}</strong>

            <span>Affected People</span>
            <strong>{form.victims}</strong>

            <span>Location</span>

            <strong>
              {form.location || "GPS coordinates captured"}
            </strong>

            {gps && (
              <>
                <span>GPS Coordinates</span>

                <strong>
                  {gps.latitude.toFixed(5)},
                  {" "}
                  {gps.longitude.toFixed(5)}
                </strong>
              </>
            )}

            <span>Status</span>
            <strong>Awaiting backend integration</strong>

          </div>

          <button
            className="ll-report-button"
            onClick={resetReport}
          >
            Create Another Report
            <ArrowRight size={18} />
          </button>

        </section>

      ) : (

        <form
          className="ll-bystander-form"
          onSubmit={handleSubmit}
        >

          {/* EMERGENCY TYPE */}

          <section className="ll-report-section">

            <div className="ll-report-heading">
              <Siren size={23} />
              <h2>Emergency Details</h2>
            </div>

            <label htmlFor="emergency-type">
              Emergency Type
            </label>

            <select
              id="emergency-type"
              name="emergencyType"
              value={form.emergencyType}
              onChange={updateField}
              required
            >
              <option>Road Accident</option>
              <option>Medical Emergency</option>
              <option>Person Unconscious</option>
              <option>Fire Accident</option>
              <option>Other Emergency</option>
            </select>

            <label htmlFor="victims">
              <Users size={17} />
              Number of Affected People
            </label>

            <select
              id="victims"
              name="victims"
              value={form.victims}
              onChange={updateField}
            >
              <option>1</option>
              <option>2</option>
              <option>3</option>
              <option>4</option>
              <option>5 or more</option>
              <option>Unknown</option>
            </select>

            <label htmlFor="description">
              Describe the Situation
            </label>

            <textarea
              id="description"
              name="description"
              placeholder="Describe what you observed..."
              value={form.description}
              onChange={updateField}
              rows={5}
            />

          </section>

          {/* LOCATION */}

          <section className="ll-report-section">

            <div className="ll-report-heading">
              <MapPin size={23} />
              <h2>Incident Location</h2>
            </div>

            <button
              type="button"
              className="ll-gps-button"
              onClick={getLocation}
              disabled={loading}
            >
              <Navigation size={19} />

              {loading
                ? "Detecting Location..."
                : "Use Current GPS Location"}
            </button>

            {gps && (

              <div className="ll-location-success">

                <CheckCircle size={19} />

                <div>
                  <strong>Location captured</strong>

                  <p>
                    Latitude: {gps.latitude.toFixed(5)}
                  </p>

                  <p>
                    Longitude: {gps.longitude.toFixed(5)}
                  </p>
                </div>

              </div>

            )}

            <label htmlFor="incident-location">
              Manual Location / Landmark
            </label>

            <input
              id="incident-location"
              name="location"
              type="text"
              placeholder="Enter road, area or nearby landmark"
              value={form.location}
              onChange={updateField}
            />

          </section>

          {/* PHOTO */}

          <section className="ll-report-section">

            <div className="ll-report-heading">
              <Camera size={23} />
              <h2>Incident Photo (Optional)</h2>
            </div>

            <p>
              Select a sample image for demonstration.
              Do not photograph victims or put yourself at risk.
            </p>

            <div className="ll-photo-upload">

              <Camera size={35} />

              <label htmlFor="incident-photo">
                Select Incident Image
              </label>

              <input
                id="incident-photo"
                type="file"
                accept="image/*"
                onChange={handlePhoto}
              />

              {photo && (
                <p>Selected: {photo.name}</p>
              )}

              <small>
                Maximum 5 MB. Image is not uploaded.
              </small>

            </div>

          </section>

          {/* REPORTER CONTACT */}

          <section className="ll-report-section">

            <div className="ll-report-heading">
              <Phone size={23} />
              <h2>Reporter Details</h2>
            </div>

            <label htmlFor="reporter-phone">
              Mobile Number (Optional)
            </label>

            <input
              id="reporter-phone"
              name="phone"
              type="tel"
              placeholder="Enter demo mobile number"
              value={form.phone}
              onChange={updateField}
              pattern="[0-9]{10}"
              maxLength={10}
            />

          </section>

          {message && (
            <div className="ll-report-error" role="alert">
              <AlertTriangle size={19} />
              {message}
            </div>
          )}

          {/* SUBMIT */}

          <button
            className="ll-report-button"
            type="submit"
            disabled={loading}
          >

            <Siren size={22} />

            Submit Emergency Report

          </button>

        </form>

      )}

    </div>
  );
}

export default Bystander;