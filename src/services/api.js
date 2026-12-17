const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");


// ==========================================
// SESSION MANAGEMENT
// ==========================================

export function getToken() {
  return localStorage.getItem("lifelink_token");
}


export function saveSession(data) {

  localStorage.setItem(
    "lifelink_token",
    data.access_token
  );

  localStorage.setItem(
    "lifelink_user",
    JSON.stringify({
      ...data.user,
      name: data.user.full_name
    })
  );
}


export function logout() {

  localStorage.removeItem("lifelink_token");

  localStorage.removeItem("lifelink_user");

}


// ==========================================
// COMMON API REQUEST FUNCTION
// ==========================================

export async function apiRequest(
  endpoint,
  method = "GET",
  body = null,
  authenticated = true
) {

  const headers = {
    "Content-Type": "application/json"
  };

  if (authenticated) {

    const token = getToken();

    if (!token) {
      throw new Error(
        "Please login to continue."
      );
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    headers
  };

  if (body !== null) {
    options.body = JSON.stringify(body);
  }

  let response;

  try {

    response = await fetch(
      `${API_URL}${endpoint}`,
      options
    );

  } catch (error) {

    console.error("API connection error:", error);

    throw new Error(
      "Unable to connect to backend. Check whether the server is running."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {

    if (
      response.status === 401 &&
      authenticated
    ) {
      logout();
    }

    let message =
      data?.detail ||
      data?.message ||
      `Request failed (${response.status})`;

    if (Array.isArray(message)) {

      message = message
        .map((item) => item.msg || "Invalid input")
        .join(", ");
    }

    if (typeof message !== "string") {
      message = "Unable to process request.";
    }

    throw new Error(message);
  }

  return data;
}


// ==========================================
// AUTHENTICATION
// ==========================================

export function registerUser(data) {

  return apiRequest(
    "/api/auth/register",
    "POST",
    data,
    false
  );
}


export function loginUser(identifier, password) {

  return apiRequest(
    "/api/auth/login",
    "POST",
    {
      identifier,
      password
    },
    false
  );
}


export function getCurrentUser() {

  return apiRequest("/api/auth/me");

}


// ==========================================
// MEDICAL PROFILE
// ==========================================

export function createMedicalProfile(data) {

  return apiRequest(
    "/api/medical-profile/",
    "POST",
    data
  );
}


export function getMedicalProfile() {

  return apiRequest(
    "/api/medical-profile/me"
  );
}


export function updateMedicalProfile(data) {

  return apiRequest(
    "/api/medical-profile/me",
    "PUT",
    data
  );
}


// ==========================================
// EMERGENCY INCIDENTS
// ==========================================

export function createSOS(data) {

  return apiRequest(
    "/api/incidents/sos",
    "POST",
    data
  );
}


export function getMyIncidents() {

  return apiRequest(
    "/api/incidents/me"
  );
}


export function getIncident(incidentId) {

  return apiRequest(
    `/api/incidents/${incidentId}`
  );
}


export function cancelIncident(incidentId, reason) {

  return apiRequest(
    `/api/incidents/${incidentId}/cancel`,
    "PATCH",
    {
      cancellation_reason: reason
    }
  );
}


// ==========================================
// HOSPITALS
// ==========================================

export function getHospitals() {

  return apiRequest(
    "/api/hospitals/"
  );
}


export function getAvailableHospitals() {

  return apiRequest(
    "/api/hospitals/available"
  );
}


// ==========================================
// EMERGENCY TRACKING
// ==========================================

export function getIncidentTimeline(incidentId) {

  return apiRequest(
    `/api/incidents/${incidentId}/timeline`
  );
}


export function getTracking(incidentId) {

  return apiRequest(
    `/api/tracking/${incidentId}`
  );
}


export function getEmergencyWorkflow(incidentId) {

  return apiRequest(
    `/api/workflow/${incidentId}`
  );
}


// ==========================================
// NOTIFICATIONS
// ==========================================

export function getNotifications() {

  return apiRequest(
    "/api/notifications/"
  );
}