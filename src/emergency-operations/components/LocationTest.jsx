import { useState } from "react";
import { getCurrentLocation } from "../services/locationService.js";

export default function LocationTest() {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function detectLocation() {
    setLoading(true);
    setError("");

    try {
      const result = await getCurrentLocation();
      setLocation(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Live GPS Location</h2>

      <button
        onClick={detectLocation}
        disabled={loading}
      >
        {loading ? "Detecting..." : "Detect My Location"}
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {location && (
        <div>
          <p>Latitude: {location.latitude}</p>
          <p>Longitude: {location.longitude}</p>
          <p>Accuracy: {location.accuracy} metres</p>
          <p>Captured: {location.capturedAt}</p>

          <a
            href={`https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View My Location on Google Maps
          </a>
        </div>
      )}
    </div>
  );
}