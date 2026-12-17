
export function getDemoClinicalHospitals() {
  const resourceUpdatedAt =
    new Date().toISOString();

  return [
    {
      id: "DEMO-HOSP-001",
      name: "Demo City Trauma Center",

      latitude: 16.5162,
      longitude: 80.6580,

      verified: true,
      capabilitiesVerified: true,

      availability: true,

      capabilities: [
        "Emergency Department",
        "Trauma Care",
        "ICU",
        "Orthopedics",
        "General Surgery",
        "Blood Bank",
        "CT Scan",
      ],

      availableICUBeds: 3,

      estimatedTravelMinutes: 12,

      resourceUpdatedAt,

      source: "Synthetic Test Fixture",

      isSimulation: true,
    },

    {
      id: "DEMO-HOSP-002",
      name: "Demo Advanced Care Hospital",

      latitude: 16.5260,
      longitude: 80.6420,

      verified: true,
      capabilitiesVerified: true,

      availability: true,

      capabilities: [
        "Emergency Department",
        "Trauma Care",
        "ICU",
        "Cardiology",
        "Neurology",
        "Neurosurgery",
        "CT Scan",
      ],

      availableICUBeds: 2,

      estimatedTravelMinutes: 18,

      resourceUpdatedAt,

      source: "Synthetic Test Fixture",

      isSimulation: true,
    },

    {
      id: "DEMO-HOSP-003",
      name: "Demo Community Hospital",

      latitude: 16.5080,
      longitude: 80.6500,

      verified: true,
      capabilitiesVerified: true,

      availability: true,

      capabilities: [
        "Emergency Department",
        "General Surgery",
      ],

      availableICUBeds: 0,

      estimatedTravelMinutes: 5,

      resourceUpdatedAt,

      source: "Synthetic Test Fixture",

      isSimulation: true,
    },

    {
      id: "DEMO-HOSP-004",
      name: "Demo Regional Trauma Hospital",

      latitude: 16.5300,
      longitude: 80.6600,

      verified: true,
      capabilitiesVerified: true,

      availability: false,

      capabilities: [
        "Emergency Department",
        "Trauma Care",
        "ICU",
        "Orthopedics",
        "Blood Bank",
      ],

      availableICUBeds: 0,

      estimatedTravelMinutes: 8,

      resourceUpdatedAt,

      source: "Synthetic Test Fixture",

      isSimulation: true,
    },
  ];
}
