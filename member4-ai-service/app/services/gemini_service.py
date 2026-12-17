import os
import json
from dotenv import load_dotenv
from google import genai

load_dotenv()

def analyze_emergency(message: str) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key is missing.")

    client = genai.Client(api_key=api_key)

    prompt = f"""
Analyze the emergency report carefully.

The report may be written in English, Telugu, Hindi,
or another Indian language.

Understand the original language and extract:
- Emergency type
- Reported location
- Number of people affected
- Reported observations
- Missing information
- Detected language

Return all extracted field values in simple English.
Set detected_language to the actual language of the
original report.

Preserve the original meaning and uncertainty.
Do not guess translations or invent missing details.
Do not diagnose or prescribe medication.
Do not provide advanced medical instructions.
Human review is mandatory.
Emergency dispatch must operate independently of AI.

Report: {message}
"""

    response = client.interactions.create(
        model="gemini-3.5-flash-lite",
        input=prompt,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": {
                "type": "object",
                "properties": {
                    "emergency_type": {"type": "string"},
                    "reported_location": {"type": "string"},
                    "people_affected": {"type": "string"},
                    "reported_observations": {"type": "string"},
                    "missing_information": {"type": "string"},
                    "detected_language": {"type": "string"}
                },
                "required": [
                    "emergency_type",
                    "reported_location",
                    "people_affected",
                    "reported_observations",
                    "missing_information",
                    "detected_language"
                ],
                "additionalProperties": False
            }
        }
    )

    if not response.output_text:
        raise ValueError("Gemini returned an empty response.")
    return json.loads(response.output_text)



