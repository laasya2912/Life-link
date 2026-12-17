from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile, File
from pydantic import BaseModel, Field

from app.services.gemini_service import analyze_emergency
from app.services.rag_service import RAGService
from app.services.answer_service import generate_rag_answer

app = FastAPI(
    title="LifeLink AI - Emergency Intelligence Service",
    version="1.0.0"
)

rag_service = RAGService()

UPLOAD_DIR = Path("medical_knowledge/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class EmergencyRequest(BaseModel):
    message: str = Field(min_length=10, max_length=5000)


class MedicalSearchRequest(BaseModel):
    question: str = Field(min_length=3, max_length=1000)


@app.get("/")
def home():
    return {
        "message": "LifeLink AI service is running",
        "status": "active"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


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
        raise HTTPException(status_code=503, detail=str(error))
    except Exception as error:
        print(f"Gemini error: {type(error).__name__}: {error}")
        raise HTTPException(
            status_code=502,
            detail="AI service is temporarily unavailable."
        )


@app.post("/upload-medical-document")
async def upload_medical_document(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    content = await file.read()

    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file. Please upload a valid PDF."
        )

    file_path = UPLOAD_DIR / "medical_manual.pdf"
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


@app.post("/search-medical-knowledge")
def search_medical_knowledge(request: MedicalSearchRequest):
    try:
        results = rag_service.retrieve(request.question)

        return {
            "status": "success",
            "results": results,
            "human_review_required": True
        }
    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception as error:
        print(f"RAG error: {type(error).__name__}: {error}")
        raise HTTPException(
            status_code=500,
            detail="Medical knowledge search is unavailable."
        )


@app.post("/ask-medical-question")
def ask_medical_question(request: MedicalSearchRequest):
    try:
        results = rag_service.retrieve(request.question)
        answer = generate_rag_answer(request.question, results)

        return {
            "status": "success",
            **answer
        }

    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error))

    except Exception as error:
        print(f"RAG answer error: {type(error).__name__}: {error}")
        raise HTTPException(
            status_code=502,
            detail="Medical answer generation is temporarily unavailable."
        )
