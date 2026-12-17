const AI_API_URL = (
  import.meta.env.VITE_AI_API_URL ||
  "http://127.0.0.1:8001"
).replace(/\/+$/, "");


async function aiRequest(endpoint, body) {

  let response;

  try {

    response = await fetch(
      `${AI_API_URL}${endpoint}`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(body),

        signal: AbortSignal.timeout(60000)
      }
    );

  } catch (error) {

    throw new Error(
      "AI service is unavailable or timed out. Please try again."
    );
  }

  const data = await response.json();

  if (!response.ok) {

    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Unable to process AI request."
    );
  }

  return data;
}


// RAG QUESTION ANSWERING

export function askMedicalQuestion(question) {

  return aiRequest(
    "/ask-medical-question",
    { question }
  );
}


// GEMINI EMERGENCY ANALYSIS

export function analyzeEmergency(message) {

  return aiRequest(
    "/analyze-emergency",
    { message }
  );
}


// MEDICAL KNOWLEDGE RETRIEVAL

export function searchMedicalKnowledge(question) {

  return aiRequest(
    "/search-medical-knowledge",
    { question }
  );
}


// AI SERVICE HEALTH CHECK

export async function getAIHealth() {

  const response = await fetch(
    `${AI_API_URL}/health`,
    {
      signal: AbortSignal.timeout(10000)
    }
  );

  if (!response.ok) {
    throw new Error("AI service unavailable.");
  }

  return response.json();
}