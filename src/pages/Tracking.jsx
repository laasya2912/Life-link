import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock3,
  MapPin,
  Navigation,
  Radio,
  ShieldCheck,
  User,
  UserCheck,
  UserX,
  Users,
  XCircle
} from "lucide-react";

export default function Tracking() {
  const [incident, setIncident] = useState(null);
  const [victimStatuses, setVictimStatuses] = useState({});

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
          localStorage.getItem("lifelink_victim_status");

        if (savedStatuses) {
          const parsedStatuses = JSON.parse(savedStatuses);

          if (
            parsedStatuses &&
            typeof parsedStatuses === "object" &&
            !Array.isArray(parsedStatuses)
          ) {
            setVictimStatuses(parsedStatuses);
          }
        }
      } catch (error) {
        console.error(
          "Unable to load tracking data:",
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


  /* =====================================================
     GET VICTIMS
  ====================================================== */

  const victims = useMemo(() => {
    if (!incident) {
      return [];
    }

    if (
      Array.isArray(incident.victims) &&
      incident.victims.length > 0
    ) {
      return incident.victims.map(
        (victim, index) => ({
          ...victim,
          id: victim.id || index + 1,
          name:
            victim.name ||
            `Victim ${index + 1}`
        })
      );
    }

    return [
      {
        id: 1,
        name: "Victim 1",
        severity:
          incident.severity || "Critical",
        status:
          victimStatuses["1"] ||
          "Awaiting Response",
        hospital:
          incident.hospital || null,
        responder:
          incident.responder || null
      },
      {
        id: 2,
        name: "Victim 2",
        severity: "Moderate",
        status:
          victimStatuses["2"] ||
          "Awaiting Response",
        hospital:
          incident.hospital || null,
        responder: null
      }
    ];
  }, [incident, victimStatuses]);


  /* =====================================================
     NORMALIZE VICTIM STATUS
  ====================================================== */

  const getVictimStatus = (victim) => {
    const storedStatus =
      victimStatuses[String(victim.id)];

    const status =
      storedStatus ||
      victim.status ||
      "Awaiting Response";

    const normalized =
      String(status).toLowerCase();

    if (
      normalized === "safe" ||
      normalized === "victim confirmed safe"
    ) {
      return "safe";
    }

    if (
      normalized === "need-help" ||
      normalized === "need help"
    ) {
      return "need-help";
    }

    if (
      normalized === "no-response" ||
      normalized === "no response"
    ) {
      return "no-response";
    }

    return "pending";
  };


  /* =====================================================
     ACTIVE / SAFE VICTIMS
  ====================================================== */

  const activeVictims = useMemo(() => {
    return victims.filter(
      (victim) =>
        getVictimStatus(victim) !== "safe"
    );
  }, [victims, victimStatuses]);


  const safeVictims = useMemo(() => {
    return victims.filter(
      (victim) =>
        getVictimStatus(victim) === "safe"
    );
  }, [victims, victimStatuses]);


  const allVictimsSafe =
    victims.length > 0 &&
    safeVictims.length === victims.length;


  /* =====================================================
     VICTIM LOCATION
  ====================================================== */

  const getVictimLocation = (
    victim,
    index
  ) => {
    if (
      victim?.location &&
      victim.location.latitude !== undefined &&
      victim.location.longitude !== undefined
    ) {
      return victim.location;
    }

    if (index === 0) {
      return {
        latitude:
          Number(
            incident?.location?.latitude
          ) || 16.5062,

        longitude:
          Number(
            incident?.location?.longitude
          ) || 80.648,

        status: "Simulated GPS"
      };
    }

    return {
      latitude: 16.5128,
      longitude: 80.6555,
      status: "Simulated GPS"
    };
  };


  /* =====================================================
     STATUS HELPERS
  ====================================================== */

  const getStatusLabel = (victim) => {
    const status =
      getVictimStatus(victim);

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


  const getStatusClass = (victim) => {
    const status =
      getVictimStatus(victim);

    if (status === "safe") {
      return "tracking-safe";
    }

    if (
      status === "need-help" ||
      status === "no-response"
    ) {
      return "tracking-danger";
    }

    return "tracking-pending";
  };


  /* =====================================================
     TIMELINE
  ====================================================== */

  const getTimeline = (victim) => {
    const status =
      getVictimStatus(victim);

    if (status === "safe") {
      return [
        {
          title: "Accident Detected",
          description:
            "LIFELINK validated multiple incident signals.",
          state: "completed"
        },
        {
          title: "Location Acquired",
          description:
            "Simulated GPS location was acquired.",
          state: "completed"
        },
        {
          title: "Victim Confirmed Safe",
          description:
            "Victim responded that emergency help is not required.",
          state: "completed"
        },
        {
          title: "Tracking Stopped",
          description:
            "LIFELINK stopped active emergency tracking for this victim.",
          state: "stopped"
        }
      ];
    }

    if (status === "need-help") {
      return [
        {
          title: "Accident Detected",
          description:
            "LIFELINK validated multiple incident signals.",
          state: "completed"
        },
        {
          title: "Location Acquired",
          description:
            "Simulated GPS location was acquired.",
          state: "completed"
        },
        {
          title: "Victim Requested Help",
          description:
            "Victim requested emergency assistance.",
          state: "completed"
        },
        {
          title: "Emergency Escalation",
          description:
            "Emergency contact and responder coordination are active.",
          state: "active"
        },
        {
          title: "Emergency Dispatch",
          description:
            "Dispatch workflow is being simulated.",
          state: "active"
        }
      ];
    }

    if (status === "no-response") {
      return [
        {
          title: "Accident Detected",
          description:
            "LIFELINK validated multiple incident signals.",
          state: "completed"
        },
        {
          title: "Location Acquired",
          description:
            "Simulated GPS location was acquired.",
          state: "completed"
        },
        {
          title: "No Response Detected",
          description:
            "The victim did not provide a confirmation.",
          state: "completed"
        },
        {
          title: "Emergency Escalation",
          description:
            "Emergency contact and responder coordination are active.",
          state: "active"
        },
        {
          title: "Emergency Dispatch",
          description:
            "Dispatch workflow is being simulated.",
          state: "active"
        }
      ];
    }

    return [
      {
        title: "Accident Detected",
        description:
          "LIFELINK validated multiple incident signals.",
        state: "completed"
      },
      {
        title: "Location Acquired",
        description:
          "Simulated GPS location was acquired.",
        state: "completed"
      },
      {
        title: "Victim Confirmation",
        description:
          "Waiting for the victim to respond.",
        state: "active"
      },
      {
        title: "Emergency Response",
        description:
          "Response will escalate if the victim needs help or does not respond.",
        state: "pending"
      }
    ];
  };


  /* =====================================================
     EMPTY STATE
  ====================================================== */

  if (!incident) {
    return (
      <main className="page-container tracking-page">

        <div className="empty-state-card">

          <Clock3 size={42} />

          <h2>
            No Active Incident
          </h2>

          <p>
            No validated accident is currently
            available for response tracking.
            Start a simulation from the Dashboard.
          </p>

        </div>

      </main>
    );
  }


  return (
    <main className="page-container tracking-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <section className="tracking-header">

        <div>

          <div className="tracking-eyebrow">
            <Radio size={15} />
            LIFELINK RESPONSE TRACKING
          </div>

          <h1>
            Emergency Response Tracking
          </h1>

          <p>
            Track emergency response independently
            for each victim involved in the incident.
          </p>

        </div>


        <div className="tracking-header-status">

          <div className="tracking-live-dot" />

          <span>
            {allVictimsSafe
              ? "Tracking Stopped"
              : "Response Monitoring Active"}
          </span>

        </div>

      </section>


      {/* =================================================
          INCIDENT SUMMARY
      ================================================= */}

      <section className="tracking-summary-strip">

        <div className="tracking-summary-item">

          <div className="tracking-summary-icon">
            <BadgeCheck size={19} />
          </div>

          <div>
            <span>INCIDENT</span>
            <strong>
              {incident.id ||
                "LL-2026-001"}
            </strong>
          </div>

        </div>


        <div className="tracking-summary-item">

          <div className="tracking-summary-icon">
            <Users size={19} />
          </div>

          <div>
            <span>VICTIMS</span>
            <strong>
              {victims.length}
            </strong>
          </div>

        </div>


        <div className="tracking-summary-item">

          <div className="tracking-summary-icon">
            <Activity size={19} />
          </div>

          <div>
            <span>ACTIVE TRACKING</span>
            <strong>
              {activeVictims.length}
            </strong>
          </div>

        </div>


        <div className="tracking-summary-item">

          <div className="tracking-summary-icon">
            <CheckCircle2 size={19} />
          </div>

          <div>
            <span>SAFE</span>
            <strong>
              {safeVictims.length}
            </strong>
          </div>

        </div>

      </section>


      {/* =================================================
          ALL VICTIMS SAFE
      ================================================= */}

      {allVictimsSafe && (
        <section className="tracking-complete-banner">

          <div className="tracking-complete-icon">
            <CheckCircle2 size={24} />
          </div>

          <div>

            <strong>
              All Victims Confirmed Safe
            </strong>

            <p>
              Every victim has confirmed they are safe.
              LIFELINK has stopped active emergency
              tracking for this incident.
            </p>

          </div>

        </section>
      )}


      {/* =================================================
          ACTIVE VICTIM TRACKING
      ================================================= */}

      {activeVictims.length > 0 && (
        <section className="tracking-section">

          <div className="tracking-section-heading">

            <div className="tracking-section-icon">
              <Navigation size={19} />
            </div>

            <div>

              <h2>
                Active Victim Tracking
              </h2>

              <p>
                Only victims who have not confirmed
                they are safe remain under emergency
                tracking.
              </p>

            </div>

          </div>


          <div className="active-victim-grid">

            {activeVictims.map(
              (victim) => {

                const originalIndex =
                  victims.findIndex(
                    (item) =>
                      item.id === victim.id
                  );

                const location =
                  getVictimLocation(
                    victim,
                    originalIndex
                  );

                const status =
                  getVictimStatus(victim);

                const hospital =
                  victim.hospital ||
                  incident.hospital;

                const responder =
                  victim.responder ||
                  (
                    victim.id === 1
                      ? incident.responder
                      : null
                  );

                return (
                  <div
                    className="active-victim-card"
                    key={victim.id}
                  >

                    {/* ---------------------------------
                        CARD HEADER
                    ---------------------------------- */}

                    <div className="active-victim-header">

                      <div className="active-victim-avatar">
                        <User size={20} />
                      </div>

                      <div className="active-victim-name">

                        <span>
                          VICTIM {victim.id}
                        </span>

                        <strong>
                          {victim.name}
                        </strong>

                      </div>

                      <div
                        className={`active-victim-status ${getStatusClass(
                          victim
                        )}`}
                      >
                        {status ===
                          "no-response" && (
                          <UserX size={13} />
                        )}

                        {status ===
                          "need-help" && (
                          <Activity size={13} />
                        )}

                        {status ===
                          "pending" && (
                          <Clock3 size={13} />
                        )}

                        {getStatusLabel(victim)}
                      </div>

                    </div>


                    {/* ---------------------------------
                        LOCATION
                    ---------------------------------- */}

                    <div className="tracking-location-box">

                      <div className="tracking-location-icon">
                        <MapPin size={19} />
                      </div>

                      <div>

                        <span>
                          CURRENT GPS LOCATION
                        </span>

                        <strong>
                          {location.latitude},{" "}
                          {location.longitude}
                        </strong>

                        <small>
                          {location.status ||
                            "Simulated GPS"}
                        </small>

                      </div>

                    </div>


                    {/* ---------------------------------
                        RESPONSE DETAILS
                    ---------------------------------- */}

                    <div className="tracking-detail-grid">

                      <div className="tracking-detail">

                        <Building2 size={17} />

                        <div>

                          <span>
                            MATCHED HOSPITAL
                          </span>

                          <strong>
                            {hospital?.name ||
                              "Hospital pending"}
                          </strong>

                          <small>
                            {hospital?.distance !=
                            null
                              ? `${hospital.distance} km away`
                              : "Availability checked"}
                          </small>

                        </div>

                      </div>


                      <div className="tracking-detail">

                        <UserCheck size={17} />

                        <div>

                          <span>
                            VERIFIED RESPONDER
                          </span>

                          <strong>
                            {responder?.name ||
                              "Responder pending"}
                          </strong>

                          <small>
                            {responder?.distance !=
                            null
                              ? `${responder.distance} km away`
                              : "Dispatch simulation"}
                          </small>

                        </div>

                      </div>

                    </div>


                    {/* ---------------------------------
                        ETA
                    ---------------------------------- */}

                    <div className="tracking-eta-row">

                      <div className="tracking-eta-icon">
                        <Clock3 size={17} />
                      </div>

                      <div>

                        <span>
                          ESTIMATED RESPONSE TIME
                        </span>

                        <strong>
                          8 min
                        </strong>

                        <small>
                          Simulated estimate
                        </small>

                      </div>

                    </div>


                    {/* ---------------------------------
                        TIMELINE
                    ---------------------------------- */}

                    <div className="victim-timeline">

                      <div className="victim-timeline-title">

                        <Activity size={16} />

                        <span>
                          Response Timeline
                        </span>

                      </div>


                      <div className="victim-timeline-list">

                        {getTimeline(victim).map(
                          (step, index) => {

                            const isLast =
                              index ===
                              getTimeline(
                                victim
                              ).length - 1;

                            return (
                              <div
                                className="victim-timeline-item"
                                key={`${victim.id}-${index}`}
                              >

                                <div className="timeline-marker-column">

                                  <div
                                    className={`timeline-marker ${step.state}`}
                                  >
                                    {step.state ===
                                      "completed" && (
                                      <CheckCircle2
                                        size={13}
                                      />
                                    )}

                                    {step.state ===
                                      "active" && (
                                      <Activity
                                        size={13}
                                      />
                                    )}

                                    {step.state ===
                                      "pending" && (
                                      <Clock3
                                        size={13}
                                      />
                                    )}

                                    {step.state ===
                                      "stopped" && (
                                      <XCircle
                                        size={13}
                                      />
                                    )}
                                  </div>

                                  {!isLast && (
                                    <div
                                      className={`timeline-line ${step.state}`}
                                    />
                                  )}

                                </div>


                                <div className="timeline-content">

                                  <strong>
                                    {step.title}
                                  </strong>

                                  <p>
                                    {step.description}
                                  </p>

                                </div>

                              </div>
                            );
                          }
                        )}

                      </div>

                    </div>


                    {/* ---------------------------------
                        TRACKING FOOTER
                    ---------------------------------- */}

                    <div className="active-victim-footer">

                      <div>
                        <ShieldCheck
                          size={15}
                        />

                        <span>
                          Emergency tracking active
                        </span>
                      </div>

                      <span>
                        {status ===
                        "pending"
                          ? "Awaiting victim response"
                          : "Monitoring response"}
                      </span>

                    </div>

                  </div>
                );
              }
            )}

          </div>

        </section>
      )}


      {/* =================================================
          SAFE VICTIMS
      ================================================= */}

      {safeVictims.length > 0 && (
        <section className="tracking-section">

          <div className="tracking-section-heading">

            <div className="tracking-section-icon safe-section-icon">
              <CheckCircle2 size={19} />
            </div>

            <div>

              <h2>
                Safe Victims
              </h2>

              <p>
                Tracking has been stopped for victims
                who confirmed they are safe.
              </p>

            </div>

          </div>


          <div className="safe-victim-list">

            {safeVictims.map(
              (victim) => {

                const originalIndex =
                  victims.findIndex(
                    (item) =>
                      item.id === victim.id
                  );

                const location =
                  getVictimLocation(
                    victim,
                    originalIndex
                  );

                return (
                  <div
                    className="safe-victim-card"
                    key={victim.id}
                  >

                    <div className="safe-victim-left">

                      <div className="safe-victim-avatar">
                        <CheckCircle2 size={19} />
                      </div>

                      <div>

                        <span>
                          VICTIM {victim.id}
                        </span>

                        <strong>
                          {victim.name}
                        </strong>

                        <small>
                          Confirmed safe • Emergency
                          tracking stopped
                        </small>

                      </div>

                    </div>


                    <div className="safe-victim-location">

                      <MapPin size={15} />

                      <span>
                        {location.latitude},{" "}
                        {location.longitude}
                      </span>

                    </div>


                    <div className="safe-victim-status">
                      <CheckCircle2 size={14} />
                      Safe
                    </div>

                  </div>
                );
              }
            )}

          </div>

        </section>
      )}


      {/* =================================================
          RESPONSE INFORMATION
      ================================================= */}

      <section className="tracking-section">

        <div className="tracking-section-heading">

          <div className="tracking-section-icon">
            <ShieldCheck size={19} />
          </div>

          <div>

            <h2>
              Response Information
            </h2>

            <p>
              Emergency coordination information for
              the active incident.
            </p>

          </div>

        </div>


        <div className="tracking-info-grid">

          <div className="tracking-info-card">

            <div className="tracking-info-card-icon">
              <Radio size={18} />
            </div>

            <div>

              <span>
                RESPONSE STATUS
              </span>

              <strong>
                {allVictimsSafe
                  ? "Completed"
                  : activeVictims.some(
                      (victim) =>
                        getVictimStatus(
                          victim
                        ) ===
                          "no-response" ||
                        getVictimStatus(
                          victim
                        ) ===
                          "need-help"
                    )
                  ? "Emergency Response Active"
                  : "Response Pending"}
              </strong>

              <small>
                {allVictimsSafe
                  ? "No victim requires active emergency tracking."
                  : "Tracking continues only for victims requiring response."}
              </small>

            </div>

          </div>


          <div className="tracking-info-card">

            <div className="tracking-info-card-icon">
              <Building2 size={18} />
            </div>

            <div>

              <span>
                PRIMARY HOSPITAL
              </span>

              <strong>
                {incident.hospital?.name ||
                  "Hospital identified"}
              </strong>

              <small>
                {incident.hospital?.distance !=
                null
                  ? `${incident.hospital.distance} km away`
                  : "Mock availability data"}
              </small>

            </div>

          </div>


          <div className="tracking-info-card">

            <div className="tracking-info-card-icon">
              <UserCheck size={18} />
            </div>

            <div>

              <span>
                PRIMARY RESPONDER
              </span>

              <strong>
                {incident.responder?.name ||
                  "Responder assigned"}
              </strong>

              <small>
                {incident.responder?.distance !=
                null
                  ? `${incident.responder.distance} km away`
                  : "Mock responder data"}
              </small>

            </div>

          </div>


          <div className="tracking-info-card">

            <div className="tracking-info-card-icon">
              <Clock3 size={18} />
            </div>

            <div>

              <span>
                ESTIMATED RESPONSE
              </span>

              <strong>
                8 min
              </strong>

              <small>
                Simulated estimate
              </small>

            </div>

          </div>

        </div>

      </section>


      {/* =================================================
          PROTOTYPE NOTICE
      ================================================= */}

      <section className="tracking-prototype-notice">

        <div className="tracking-prototype-icon">
          <Radio size={19} />
        </div>

        <div>

          <strong>
            Prototype / Simulation
          </strong>

          <p>
            GPS location, hospital availability,
            responder availability and dispatch
            are simulated. Estimated response time
            is not a guaranteed ambulance arrival time.
          </p>

        </div>

      </section>

    </main>
  );
}