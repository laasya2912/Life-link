from app.services.document_processor import extract_pdf_text, split_into_chunks
from app.services.embedding_service import EmbeddingService
from app.services.vector_database import VectorDatabase


class RAGService:
    def __init__(self):
        self.embedding_service = EmbeddingService()
        self.vector_database = VectorDatabase()

        self.ready = self.vector_database.load_index()

    def load_document(self, pdf_path: str):
        pages = extract_pdf_text(pdf_path)
        chunks = split_into_chunks(pages)

        if not chunks:
            raise ValueError("No readable text found in PDF.")

        texts = [chunk["text"] for chunk in chunks]
        embeddings = self.embedding_service.create_embeddings(texts)

        total = self.vector_database.build_index(embeddings, chunks)

        self.vector_database.save_index()
        self.ready = True

        return {
            "pages_processed": len(pages),
            "chunks_created": total,
            "index_saved": True
        }

    def retrieve(self, question: str, top_k: int = 3):
        if not self.ready:
            raise ValueError("Load a medical document first.")

        query_embedding = self.embedding_service.create_embeddings(
            [question]
        )[0]

        return self.vector_database.search(query_embedding, top_k)
