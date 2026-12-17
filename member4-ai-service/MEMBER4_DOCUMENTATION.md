# LifeLink AI - Member 4
## AI, LLM and RAG Engineer

### 1. Gemini AI Integration
Integrated Gemini AI to understand emergency reports and extract:
- Emergency type
- Reported location
- People affected
- Reported observations
- Missing information
- Detected language

### 2. Multilingual Support
Tested emergency messages in:
- Telugu
- Hindi
- English

AI converts extracted information into simple English.

### 3. Medical Knowledge Base
Processed a medical first-aid PDF document for emergency knowledge retrieval.

### 4. RAG Pipeline
- Extracted text from PDF pages.
- Divided text into chunks.
- Generated embeddings using Sentence Transformers.
- Stored embeddings in FAISS vector database.
- Retrieved relevant medical information.
- Generated answers using Gemini with retrieved context.

### 5. Safety
- No diagnosis or prescription.
- Missing information is not invented.
- Human review is required.
- Emergency dispatch operates independently of AI.

### 6. Testing
- Telugu emergency analysis: Passed.
- Hindi emergency analysis: Passed.
- English emergency analysis: Tested.
- RAG document retrieval: Tested.
- RAG answer generation: Tested.
- Invalid input validation: Passed.
- Python compilation: Passed.

### 7. Technology Stack
Python, FastAPI, Gemini API, Sentence Transformers, FAISS, PyPDF.
