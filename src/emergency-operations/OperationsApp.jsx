
import AmbulanceDashboard from "./pages/AmbulanceDashboard.jsx";

import NearbyHospitals from "./pages/NearbyHospitals.jsx";

import AmbulanceRegistration from "./pages/AmbulanceRegistration.jsx";

export default function OperationsApp() {
  return (
    <div className="eo-app">

      <div className="eo-container">
        <AmbulanceRegistration />
      </div>

      <AmbulanceDashboard />

      <div className="eo-container">
        <NearbyHospitals />
      </div>

    </div>
  );
}
