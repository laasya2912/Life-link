export function findNearestAvailableResponder(responders = []) {
  if (!Array.isArray(responders)) {
    return null;
  }

  const availableResponders = responders.filter((responder) => {
    if (!responder) {
      return false;
    }

    return (
      responder.status === "Available" ||
      responder.available === true
    );
  });

  if (availableResponders.length === 0) {
    return null;
  }

  return [...availableResponders].sort(
    (a, b) =>
      Number(a.distance || 999) -
      Number(b.distance || 999)
  )[0];
}


export function createEscalation(responder = null) {
  return {
    status: "active",

    emergencyContact: {
      status: "notified",
      message:
        "Emergency contact notification simulated."
    },

    responder: {
      status: responder
        ? "assigned"
        : "unavailable",
      name: responder?.name || "No responder available",
      message: responder
        ? "Verified responder assigned."
        : "No verified responder is currently available."
    },

    dispatch: {
      status: "simulated",
      message:
        "Emergency dispatch simulation initiated."
    }
  };
}


export function cancelEscalation() {
  return {
    status: "cancelled",

    emergencyContact: {
      status: "cancelled",
      message:
        "Emergency contact notification cancelled."
    },

    responder: {
      status: "cancelled",
      message:
        "Responder escalation cancelled."
    },

    dispatch: {
      status: "cancelled",
      message:
        "Emergency dispatch simulation cancelled."
    }
  };
}


export function getEscalationFlow(responder = null) {
  const responderAvailable =
    responder &&
    (
      responder.status === "Available" ||
      responder.available === true
    );

  return [
    {
      id: 1,
      title: "Accident Detected",
      description:
        "LIFELINK validated multiple incident signals.",
      status: "completed"
    },

    {
      id: 2,
      title: "Emergency Contact",
      description:
        "Emergency contact notification simulated.",
      status: "completed"
    },

    {
      id: 3,
      title: "Verified Responder",
      description: responderAvailable
        ? `${responder.name} has been selected as the nearest available verified responder.`
        : "No verified responder is currently available.",
      status: responderAvailable
        ? "completed"
        : "pending"
    },

    {
      id: 4,
      title: "Emergency Dispatch",
      description:
        "Emergency dispatch workflow is being simulated.",
      status: "active"
    }
  ];
}