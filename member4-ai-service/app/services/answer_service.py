import os
from dotenv import load_dotenv
from google import genai

load_dotenv()


def generate_rag_answer(question: str, retrieved_chunks: list) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key is missing.")

    client = genai.Client(api_key=api_key)

    context = ""

    for index, chunk in enumerate(retrieved_chunks, start=1):
        context += (
            f"\nSource {index}: {chunk['source']}, "
            f"Page {chunk['page']}\n"
            f"Content: {chunk['text']}\n"
        )

    prompt = f"""
You are LifeLink AI, an emergency first-aid information assistant.

Answer the user's question using ONLY the supplied medical context.

Rules:
- Do not invent medical facts.
- Do not diagnose or prescribe medication.
- Do not provide advanced medical procedures to untrained users.
- For an immediate emergency, advise contacting local emergency services.
- If the context does not contain the answer, clearly say so.
- Keep the answer simple and understandable.
- Include citations using the source filename and page number.
- A qualified human professional must review the response.

MEDICAL CONTEXT:
{context}

USER QUESTION:
{question}

Provide a helpful answer with source citations.
"""

    response = client.interactions.create(
        model="gemini-3.5-flash-lite",
        input=prompt
    )

    if not response.output_text:
        raise ValueError("Gemini returned an empty answer.")

    answer_text = response.output_text

    if "does not contain the answer" in answer_text.lower():
        citations = []
    else:
        citations = [
            {
                "source": chunk["source"],
                "page": chunk["page"]
            }
            for chunk in retrieved_chunks
        ]

    return {
        "answer": response.output_text,
        "citations": citations,
        "human_review_required": True
    }

