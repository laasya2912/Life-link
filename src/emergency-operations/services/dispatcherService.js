
import {
  getAmbulance,
  getEmergencyRequests,
} from "./operationsService.js";

import {
  getRegisteredAmbulance,
} from "./ambulanceRegistryService.js";

import {
  getRegisteredHospital,
} from "./hospitalRegistryService.js";

import {
  getCoordinationRequests,
} from "./hospitalCoordinationService.js";

export function getDispatcherOverview() {
  const emergencies = getEmergencyRequests();
  const ambulance = getAmbulance();

  const registeredAmbulance =
    getRegisteredAmbulance();

  const hospital = getRegisteredHospital();

  const coordination =
    getCoordinationRequests();

  const pending = emergencies.filter(
    item => item.status === "Pending"
  );

  const active = emergencies.filter(
    item =>
      ![
        "Pending",
        "Completed",
        "Cancelled",
        "Declined",
      ].includes(item.status)
  );

  const completed = emergencies.filter(
    item => item.status === "Completed"
  );

  const critical = emergencies.filter(
    item =>
      (
        item.assessment?.clinicalPriority ||
        item.severity
      ) === "Critical" &&
      ![
        "Completed",
        "Cancelled",
        "Declined",
      ].includes(item.status)
  );

  return {
    generatedAt: new Date().toISOString(),

    statistics: {
      totalEmergencies: emergencies.length,
      pendingEmergencies: pending.length,
      activeEmergencies: active.length,
      completedEmergencies: completed.length,
      criticalEmergencies: critical.length,

      availableDemoAmbulances:
        ambulance.status === "Available" ? 1 : 0,

      busyDemoAmbulances:
        ambulance.status === "Busy" ? 1 : 0,

      registeredHospitalCount:
        hospital ? 1 : 0,

      pendingHospitalRequests:
        coordination.filter(
          item => item.status === "Pending"
        ).length,
    },

    emergencies,
    pending,
    active,
    completed,
    critical,

    ambulance,
    registeredAmbulance,
    hospital,
    coordination,

    isSimulation: true,
  };
}
