import os
import secrets
from pathlib import Path

from fastapi import (
    FastAPI,
    HTTPException,
    UploadFile,
    File,
    Header
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.services.gemini_service import analyze_emergency
from app.services.rag_service import RAGService
from app.services.answer_service import generate_rag_answer


app = FastAPI(
    title="LifeLink AI - Emergency Intelligence Service",
    version="1.0.0"
)


# CORS CONFIGURATION

origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://localhost:5174"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Admin-Key"]
)


# INITIALIZE RAG SERVICE

rag_service = RAGService()

UPLOAD_DIR = Path("medical_knowledge/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# REQUEST SCHEMAS

class EmergencyRequest(BaseModel):
    message: str = Field(
        min_length=10,
        max_length=5000
    )


class MedicalSearchRequest(BaseModel):
    question: str = Field(
        min_length=3,
        max_length=1000
    )


# ROOT ENDPOINT

@app.get("/")
def home():
    return {
        "message": "LifeLink AI service is running",
        "status": "active"
    }


# HEALTH CHECK

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "rag_ready": rag_service.ready,
        "gemini_configured": bool(
            os.getenv("GEMINI_API_KEY")
        )
    }


# EMERGENCY ANALYSIS

@app.post("/analyze-emergency")
def emergency_analyzer(request: EmergencyRequest):

    try:

        result = analyze_emergency(request.message)

        return {
            "status": "success",
            "analysis": result,
            "human_review_required": True
        }

    except ValueError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

    except Exception as error:

        print(f"Gemini error: {type(error).__name__}")

        raise HTTPException(
            status_code=502,
            detail="AI service is temporarily unavailable."
        )


# MEDICAL DOCUMENT UPLOAD

@app.post("/upload-medical-document")
async def upload_medical_document(
    file: UploadFile = File(...),
    x_admin_key: str = Header(default="")
):

    admin_key = os.getenv("RAG_ADMIN_KEY")

    if not admin_key:
        raise HTTPException(
            status_code=503,
            detail="Document upload is disabled."
        )

    if not secrets.compare_digest(
        x_admin_key.encode(),
        admin_key.encode()
    ):
        raise HTTPException(
            status_code=403,
            detail="Unauthorized document upload."
        )

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    max_size = 20 * 1024 * 1024

    content = await file.read(max_size + 1)

    if len(content) > max_size:
        raise HTTPException(
            status_code=413,
            detail="PDF must be smaller than 20 MB."
        )

    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    file_path = UPLOAD_DIR / Path(file.filename).name
    file_path.write_bytes(content)

    try:

        result = rag_service.load_document(str(file_path))

        return {
            "status": "success",
            "message": "Medical document processed successfully.",
            **result
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Document processing failed: {type(error).__name__}"
        )


# SEARCH MEDICAL KNOWLEDGE

@app.post("/search-medical-knowledge")
def search_medical_knowledge(
    request: MedicalSearchRequest
):

    try:

        results = rag_service.retrieve(
            request.question
        )

        return {
            "status": "success",
            "results": results,
            "human_review_required": True
        }

    except ValueError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

    except Exception as error:

        print(f"RAG error: {type(error).__name__}")

        raise HTTPException(
            status_code=500,
            detail="Medical knowledge search is unavailable."
        )


# RAG QUESTION ANSWERING

@app.post("/ask-medical-question")
def ask_medical_question(
    request: MedicalSearchRequest
):

    try:

        results = rag_service.retrieve(
            request.question
        )

        answer = generate_rag_answer(
            request.question,
            results
        )

        return {
            "status": "success",
            **answer
        }

    except ValueError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

    except Exception as error:

        print(f"RAG answer error: {type(error).__name__}")

        raise HTTPException(
            status_code=502,
            detail="Medical answer generation is temporarily unavailable."
        )