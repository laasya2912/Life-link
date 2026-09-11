import { useEffect, useState } from "react";

import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Building2,
  CircleAlert,
  Clock3,
  Crosshair,
  MapPin,
  Radio,
  ShieldCheck,
  User,
  UserCheck,
  UserX,
  Users,
  Navigation,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

function MapCenter({ latitude, longitude }) {
  const map = useMap();

  useEffect(() => {
    map.setView([latitude, longitude], 15);
  }, [map, latitude, longitude]);

  return null;
}

function Incident() {
  const [incident, setIncident] = useState(null);

  const [victimStatuses, setVictimStatuses] = useState({});

  const [selectedLocation, setSelectedLocation] =
    useState(null);

  /*
   * Load the validated incident from localStorage.
   */
  useEffect(() => {
    const loadIncident = () => {
      try {
        const savedIncident =
          localStorage.getItem("lifelink_incident");

        if (savedIncident) {
          setIncident(JSON.parse(savedIncident));
        } else {
          setIncident(null);
        }

        const savedStatuses =
          localStorage.getItem(
            "lifelink_victim_status"
          );

        if (savedStatuses) {
          const parsedStatuses =
            JSON.parse(savedStatuses);

          if (
            parsedStatuses &&
            typeof parsedStatuses === "object"
          ) {
            setVictimStatuses(parsedStatuses);
          }
        } else {
          setVictimStatuses({});
        }
      } catch (error) {
        console.error(
          "Unable to load incident details:",
          error
        );

        setIncident(null);
        setVictimStatuses({});
      }
    };

    loadIncident();

    window.addEventListener(
      "storage",
      loadIncident
    );

    return () => {
      window.removeEventListener(
        "storage",
        loadIncident
      );
    };
  }, []);

  /*
   * No active incident.
   */
  if (!incident) {
    return (
      <div className="incident-page">
        <div className="empty-state">
          <CircleAlert size={48} />

          <h2>No Active Incident</h2>

          <p>
            There is currently no validated incident.
            Use the Dashboard to simulate an incoming
            incident signal.
          </p>
        </div>
      </div>
    );
  }

  const incidentLocation =
    incident.location || {};

  /*
   * Default simulated locations.
   *
   * Victim 1 and Victim 2 intentionally have
   * different coordinates for the demo.
   */
  const defaultVictimLocations = [
    {
      latitude: 16.5062,
      longitude: 80.648,
      status: "Simulated GPS",
    },
    {
      latitude: 16.5128,
      longitude: 80.6555,
      status: "Simulated GPS",
    },
  ];

  /*
   * Use saved victim data if available.
   * Otherwise create the two demo victims.
   */
  const victims =
    Array.isArray(incident.victims) &&
    incident.victims.length > 0
      ? incident.victims
      : [
          {
            id: 1,
            name: "Victim 1",
            severity:
              incident.severity || "Critical",
            status: "Awaiting Response",
            hospital:
              incident.hospital || null,
            responder:
              incident.responder || null,
            location:
              defaultVictimLocations[0],
          },
          {
            id: 2,
            name: "Victim 2",
            severity: "Moderate",
            status: "Awaiting Response",
            hospital:
              incident.hospital || null,
            responder: null,
            location:
              defaultVictimLocations[1],
          },
        ];

  /*
   * Get an individual victim's GPS location.
   */
  const getVictimLocation = (
    victim,
    index
  ) => {
    if (
      victim.location &&
      victim.location.latitude !== undefined &&
      victim.location.longitude !== undefined
    ) {
      return victim.location;
    }

    return (
      defaultVictimLocations[index] ||
      defaultVictimLocations[0]
    );
  };

  /*
   * Get victim response status.
   */
  const getVictimStatus = (victim) => {
    const status =
      victimStatuses[victim.id];

    if (status) {
      return status;
    }

    /*
     * Convert saved Dashboard text status
     * back into the internal status values.
     */
    if (victim.status) {
      if (victim.status === "Safe") {
        return "safe";
      }

      if (
        victim.status === "Needs Help" ||
        victim.status === "Need Help"
      ) {
        return "need-help";
      }

      if (
        victim.status === "No Response"
      ) {
        return "no-response";
      }
    }

    return "Awaiting Response";
  };

  /*
   * Human-readable status.
   */
  const getStatusLabel = (status) => {
    if (status === "safe") {
      return "Safe";
    }

    if (status === "need-help") {
      return "Need Help";
    }

    if (status === "no-response") {
      return "No Response";
    }

    return "Awaiting Response";
  };

  /*
   * Status CSS class.
   */
  const getStatusClass = (status) => {
    if (status === "safe") {
      return "safe";
    }

    if (
      status === "need-help" ||
      status === "no-response"
    ) {
      return "danger";
    }

    return "pending";
  };

  /*
   * Confirmed detection signals.
   */
  const detectedSignals =
    incident.detectedSignals || [];

  /*
   * Number of victims who have responded.
   */
  const responseCount = victims.filter(
    (victim) => {
      const status =
        getVictimStatus(victim);

      return (
        status === "safe" ||
        status === "need-help" ||
        status === "no-response"
      );
    }
  ).length;

  /*
   * Number of victims requiring escalation.
   */
  const escalationCount = victims.filter(
    (victim) => {
      const status =
        getVictimStatus(victim);

      return (
        status === "need-help" ||
        status === "no-response"
      );
    }
  ).length;

  /*
   * Open exact location map for selected victim.
   */
  const openLocation = (
    victim,
    index
  ) => {
    const location =
      getVictimLocation(
        victim,
        index
      );

    setSelectedLocation({
      victimName:
        victim.name ||
        `Victim ${index + 1}`,

      latitude: Number(
        location.latitude
      ),

      longitude: Number(
        location.longitude
      ),
    });
  };

  return (
    <div className="incident-page">

      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="incident-header">

        <div>

          <div className="page-kicker">
            <Radio size={14} />
            EMERGENCY INCIDENT
          </div>

          <h1>
            Incident Details
          </h1>

          <p>
            Validated accident information and
            emergency coordination details for
            all affected victims.
          </p>

        </div>

        <div className="incident-id-box">

          <span>
            INCIDENT ID
          </span>

          <strong>
            {incident.id ||
              "LL-2026-001"}
          </strong>

        </div>

      </div>


      {/* =====================================================
          INCIDENT STATUS
      ====================================================== */}

      <div className="incident-status-strip">

        <div className="incident-status-main">

          <div className="status-icon">
            <BadgeCheck size={24} />
          </div>

          <div>

            <span>
              Incident Status
            </span>

            <strong>
              Incident Validated
            </strong>

          </div>

        </div>


        <div className="status-strip-item">

          <span>
            Severity
          </span>

          <strong className="critical-text">

            {incident.severity ||
              "Critical"}

          </strong>

        </div>


        <div className="status-strip-item">

          <span>
            Victims
          </span>

          <strong>
            {victims.length}
          </strong>

        </div>


        <div className="status-strip-item">

          <span>
            Responses
          </span>

          <strong>
            {responseCount}/
            {victims.length}
          </strong>

        </div>

      </div>


      {/* =====================================================
          SIGNAL VALIDATION
      ====================================================== */}

      <section className="section-block">

        <div className="section-heading">

          <div className="heading-icon">
            <Activity size={20} />
          </div>

          <div>

            <h2>
              Signal Validation
            </h2>

            <p>
              Multiple incoming signals were
              evaluated before confirming
              the incident.
            </p>

          </div>

        </div>


        <div className="validation-layout">

          <div className="validation-score">

            <div className="score-circle">

              <strong>
                {incident.confidence ??
                  0}%
              </strong>

              <span>
                CONFIDENCE
              </span>

            </div>


            <div>

              <strong>
                Incident Signal Validated
              </strong>

              <p>

                {incident.signalCount ??
                  incident.signalsConfirmed ??
                  detectedSignals.length}

                {" "}
                signals confirmed

              </p>

            </div>

          </div>


          <div className="signals-container">

            {detectedSignals.length >
            0 ? (
              detectedSignals.map(
                (
                  signal,
                  index
                ) => (
                  <div
                    className="signal-chip"
                    key={`${signal}-${index}`}
                  >
                    <ShieldCheck
                      size={15}
                    />

                    {signal}
                  </div>
                )
              )
            ) : (
              <div className="signal-chip">

                <ShieldCheck
                  size={15}
                />

                Signals Confirmed

              </div>
            )}

          </div>

        </div>

      </section>


      {/* =====================================================
          SEVERITY ASSESSMENT
      ====================================================== */}

      <section className="section-block">

        <div className="section-heading">

          <div className="heading-icon danger-icon">

            <AlertTriangle
              size={20}
            />

          </div>

          <div>

            <h2>
              Severity Assessment
            </h2>

            <p>
              Rule-based assessment using
              validated incident signals.
            </p>

          </div>

        </div>


        <div className="severity-grid">

          <div className="severity-card critical-card">

            <span>
              Severity Level
            </span>

            <strong>
              {incident.severity ||
                "Critical"}
            </strong>

          </div>


          <div className="severity-card">

            <span>
              Risk Score
            </span>

            <strong>
              {incident.score ?? 0}
            </strong>

          </div>


          <div className="severity-card">

            <span>
              Assessment Confidence
            </span>

            <strong>
              {incident.confidence ??
                0}%
            </strong>

          </div>

        </div>


        <div className="assessment-reason">

          <strong>
            Assessment Reason
          </strong>

          <p>

            {incident.reason ||
              "Multiple high-impact crash signals detected."}

          </p>

        </div>

      </section>


      {/* =====================================================
          ACCIDENT LOCATIONS
      ====================================================== */}

      <section className="section-block">

        <div className="section-heading">

          <div className="heading-icon">

            <MapPin size={20} />

          </div>

          <div>

            <h2>
              Accident Locations
            </h2>

            <p>
              Each victim has an independent
              simulated GPS location associated
              with the incident.
            </p>

          </div>

        </div>


        <div className="location-victim-grid">

          {victims.map(
            (victim, index) => {

              const victimLocation =
                getVictimLocation(
                  victim,
                  index
                );

              const status =
                getVictimStatus(
                  victim
                );

              return (
                <div
                  className="location-model-card"
                  key={
                    victim.id ||
                    index
                  }
                >

                  {/* CARD HEADER */}

                  <div className="location-model-header">

                    <div className="location-model-avatar">

                      <User size={19} />

                    </div>


                    <div className="location-model-person">

                      <span>
                        VICTIM{" "}
                        {index + 1}
                      </span>

                      <strong>
                        {victim.name ||
                          `Victim ${
                            index + 1
                          }`}
                      </strong>

                      <small>
                        Individual accident
                        location
                      </small>

                    </div>


                    <div
                      className={`location-model-badge ${
                        status === "safe"
                          ? "safe"
                          : ""
                      }`}
                    >

                      <span />

                      {status === "safe"
                        ? "Tracking Stopped"
                        : "GPS Active"}

                    </div>

                  </div>


                  {/* CARD BODY */}

                  <div className="location-model-body">

                    <div className="location-model-detail">

                      <div className="location-model-icon">

                        <Crosshair
                          size={17}
                        />

                      </div>

                      <div>

                        <span>
                          GPS LOCATION
                        </span>

                        <strong>
                          {
                            victimLocation.latitude
                          }
                          ,{" "}
                          {
                            victimLocation.longitude
                          }
                        </strong>

                        <small>
                          {
                            victimLocation.status ||
                            "Simulated GPS"
                          }
                        </small>

                      </div>

                    </div>


                    <div className="location-model-detail">

                      <div className="location-model-icon">

                        <MapPin
                          size={17}
                        />

                      </div>

                      <div>

                        <span>
                          LOCATION STATUS
                        </span>

                        <strong>

                          {status === "safe"
                            ? "Tracking Stopped"
                            : "Location Available"}

                        </strong>

                        <small>

                          {status === "safe"
                            ? "Victim confirmed safe"
                            : "Coordinates ready for navigation"}

                        </small>

                      </div>

                    </div>

                  </div>


                  {/* CARD FOOTER */}

                  <div className="location-model-footer">

                    <div className="location-model-footer-text">

                      <Navigation
                        size={14}
                      />

                      <span>
                        View victim's exact
                        accident location
                      </span>

                    </div>


                    <button
                      type="button"
                      className="location-model-button"
                      onClick={() =>
                        openLocation(
                          victim,
                          index
                        )
                      }
                    >

                      <Navigation
                        size={14}
                      />

                      View Exact Location

                    </button>

                  </div>

                </div>
              );
            }
          )}

        </div>

      </section>


      {/* =====================================================
          VICTIM DETAILS
      ====================================================== */}

      <section className="section-block">

        <div className="section-heading">

          <div className="heading-icon">

            <Users size={20} />

          </div>

          <div>

            <h2>
              Victim Details
            </h2>

            <p>
              Each victim has an independent
              response status and GPS location.
            </p>

          </div>

        </div>


        <div className="victims-grid">

          {victims.map(
            (victim, index) => {

              const status =
                getVictimStatus(
                  victim
                );

              const hospital =
                victim.hospital ||
                incident.hospital ||
                null;

              const responder =
                victim.responder ||
                (index === 0
                  ? incident.responder
                  : null);

              const victimSeverity =
                victim.severity ||
                (index === 0
                  ? incident.severity
                  : "Moderate");

              const victimLocation =
                getVictimLocation(
                  victim,
                  index
                );

              return (
                <div
                  className="victim-panel"
                  key={
                    victim.id ||
                    index
                  }
                >

                  {/* VICTIM HEADER */}

                  <div className="victim-panel-header">

                    <div className="victim-profile">

                      <div className="victim-avatar">

                        <User size={20} />

                      </div>

                      <div>

                        <h3>
                          {victim.name ||
                            `Victim ${
                              index + 1
                            }`}
                        </h3>

                        <span>
                          Individual emergency
                          record
                        </span>

                      </div>

                    </div>


                    <div
                      className={`victim-response ${getStatusClass(
                        status
                      )}`}
                    >
                      {getStatusLabel(
                        status
                      )}
                    </div>

                  </div>


                  {/* VICTIM INFORMATION */}

                  <div className="victim-info-grid">

                    {/* SEVERITY */}

                    <div className="victim-info">

                      <AlertTriangle
                        size={17}
                      />

                      <div>

                        <span>
                          Severity
                        </span>

                        <strong>
                          {victimSeverity}
                        </strong>

                      </div>

                    </div>


                    {/* RESPONSE */}

                    <div className="victim-info">

                      {status ===
                      "safe" ? (
                        <UserCheck
                          size={17}
                        />
                      ) : status ===
                        "need-help" ? (
                        <ShieldCheck
                          size={17}
                        />
                      ) : (
                        <UserX
                          size={17}
                        />
                      )}

                      <div>

                        <span>
                          Victim Response
                        </span>

                        <strong>
                          {getStatusLabel(
                            status
                          )}
                        </strong>

                      </div>

                    </div>


                    {/* HOSPITAL */}

                    <div className="victim-info">

                      <Building2
                        size={17}
                      />

                      <div>

                        <span>
                          Hospital
                        </span>

                        <strong>
                          {hospital?.name ||
                            "Hospital pending"}
                        </strong>

                        {hospital?.distance !==
                          undefined && (
                          <small>
                            {
                              hospital.distance
                            }{" "}
                            km away
                          </small>
                        )}

                      </div>

                    </div>


                    {/* RESPONDER */}

                    <div className="victim-info">

                      <ShieldCheck
                        size={17}
                      />

                      <div>

                        <span>
                          Responder
                        </span>

                        <strong>
                          {responder?.name ||
                            "Responder pending"}
                        </strong>

                        {responder?.distance !==
                          undefined && (
                          <small>
                            {
                              responder.distance
                            }{" "}
                            km away
                          </small>
                        )}

                      </div>

                    </div>

                  </div>


                  {/* VICTIM GPS */}

                  <div className="victim-location-footer">

                    <MapPin size={14} />

                    <div className="victim-gps-text">

                      <span>
                        VICTIM GPS LOCATION
                      </span>

                      <strong>
                        {
                          victimLocation.latitude
                        }
                        ,{" "}
                        {
                          victimLocation.longitude
                        }
                      </strong>

                    </div>


                    <button
                      type="button"
                      className="view-location-button"
                      onClick={() =>
                        openLocation(
                          victim,
                          index
                        )
                      }
                    >

                      <Navigation
                        size={14}
                      />

                      View Exact Location

                    </button>

                  </div>

                </div>
              );
            }
          )}

        </div>


        {/* ===================================================
            EXACT LOCATION MAP
        ==================================================== */}

        {selectedLocation && (
          <div className="exact-location-panel">

            <div className="exact-location-header">

              <div>

                <div className="exact-location-title">

                  <MapPin size={18} />

                  <strong>
                    {
                      selectedLocation.victimName
                    }{" "}
                    Exact Location
                  </strong>

                </div>

                <p>

                  Simulated GPS coordinates:

                  {" "}

                  {
                    selectedLocation.latitude
                  }
                  ,{" "}
                  {
                    selectedLocation.longitude
                  }

                </p>

              </div>


              <button
                type="button"
                className="close-map-button"
                onClick={() =>
                  setSelectedLocation(
                    null
                  )
                }
              >
                Close Map
              </button>

            </div>


            <div className="exact-location-map">

              <MapContainer
                center={[
                  selectedLocation.latitude,
                  selectedLocation.longitude,
                ]}
                zoom={15}
                scrollWheelZoom={true}
                style={{
                  height: "390px",
                  width: "100%",
                }}
              >

                <MapCenter
                  latitude={
                    selectedLocation.latitude
                  }
                  longitude={
                    selectedLocation.longitude
                  }
                />

                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <CircleMarker
                  center={[
                    selectedLocation.latitude,
                    selectedLocation.longitude,
                  ]}
                  radius={13}
                  pathOptions={{
                    color: "#dc2626",
                    fillColor: "#ef4444",
                    fillOpacity: 0.8,
                    weight: 3,
                  }}
                >

                  <Popup>

                    <strong>
                      {
                        selectedLocation.victimName
                      }
                    </strong>

                    <br />

                    Exact simulated location:

                    <br />

                    {
                      selectedLocation.latitude
                    }
                    ,{" "}
                    {
                      selectedLocation.longitude
                    }

                  </Popup>

                </CircleMarker>

              </MapContainer>

            </div>

          </div>
        )}

      </section>


      {/* =====================================================
          RESPONSE SUMMARY
      ====================================================== */}

      <section className="section-block">

        <div className="section-heading">

          <div className="heading-icon">

            <Clock3 size={20} />

          </div>

          <div>

            <h2>
              Emergency Response Summary
            </h2>

            <p>
              Current coordination status for
              this incident.
            </p>

          </div>

        </div>


        <div className="tracking-summary">

          <div className="tracking-summary-card">

            <Radio size={18} />

            <div>

              <span>
                Incident
              </span>

              <strong>
                Validated
              </strong>

            </div>

          </div>


          <div className="tracking-summary-card">

            <Users size={18} />

            <div>

              <span>
                Victims
              </span>

              <strong>
                {victims.length} tracked
              </strong>

            </div>

          </div>


          <div className="tracking-summary-card">

            <ShieldCheck size={18} />

            <div>

              <span>
                Escalations
              </span>

              <strong>

                {escalationCount > 0
                  ? `${escalationCount} active`
                  : "None active"}

              </strong>

            </div>

          </div>


          <div className="tracking-summary-card">

            <Clock3 size={18} />

            <div>

              <span>
                Response Estimate
              </span>

              <strong>
                8 min
              </strong>

            </div>

          </div>

        </div>

      </section>


      {/* =====================================================
          PROTOTYPE NOTICE
      ====================================================== */}

      <div className="prototype-notice">

        <div className="prototype-icon">

          <CircleAlert size={19} />

        </div>

        <div>

          <strong>
            Prototype Data Notice
          </strong>

          <p>

            Signal source: Simulated.
            Location: Simulated GPS.
            Hospital availability: Mock Data.
            Responder availability: Mock Data.
            Dispatch: Simulation.
            Estimated response times are simulated
            and do not guarantee real-world arrival.

          </p>

        </div>

      </div>

    </div>
  );
}

export default Incident;