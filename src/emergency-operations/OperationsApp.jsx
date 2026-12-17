import { useState } from "react";

import {
  Ambulance,
  Hospital,
  MapPin,
  Radio,
} from "lucide-react";

import AmbulanceDashboard
  from "./pages/AmbulanceDashboard.jsx";

import AmbulanceRegistration
  from "./pages/AmbulanceRegistration.jsx";

import NearbyHospitals
  from "./pages/NearbyHospitals.jsx";

import HospitalDashboard
  from "./pages/HospitalDashboard.jsx";

import DispatcherDashboard
  from "./pages/DispatcherDashboard.jsx";

const tabs = [
  {
    id: "ambulance",
    label: "Ambulance Operations",
    Icon: Ambulance,
  },
  {
    id: "hospital",
    label: "Hospital Operations",
    Icon: Hospital,
  },
  {
    id: "discovery",
    label: "Nearby Hospitals",
    Icon: MapPin,
  },
  {
    id: "dispatcher",
    label: "Emergency Control Room",
    Icon: Radio,
  },
];

export default function OperationsApp() {
  const [activeTab, setActiveTab] =
    useState("ambulance");

  return (
    <div className="eo-app">

      <header className="eo-operations-nav">

        <div className="eo-operations-brand">

          <Radio size={28} />

          <div>
            <strong>LifeLink AI</strong>

            <small>
              Emergency Operations Center
            </small>
          </div>

          <span className="eo-demo-badge">
            Prototype
          </span>

        </div>

        <nav className="eo-operations-tabs">

          {tabs.map(({ id, label, Icon }) => (

            <button
              type="button"
              key={id}
              className={
                activeTab === id
                  ? "eo-nav-tab active"
                  : "eo-nav-tab"
              }
              aria-pressed={activeTab === id}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={19} />
              {label}
            </button>

          ))}

        </nav>

      </header>

      <div hidden={activeTab !== "ambulance"}>

        <div className="eo-container">
          <AmbulanceRegistration />
        </div>

        <AmbulanceDashboard />

      </div>

      <div hidden={activeTab !== "hospital"}>
        <HospitalDashboard />
      </div>

      {activeTab === "discovery" && (
        <div className="eo-container">
          <NearbyHospitals />
        </div>
      )}

      {activeTab === "dispatcher" && (
        <div className="eo-container">
          <DispatcherDashboard />
        </div>
      )}

    </div>
  );
}
