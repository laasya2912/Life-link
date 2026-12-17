from pathlib import Path
from pypdf import PdfReader


def extract_pdf_text(pdf_path: str) -> list:
    path = Path(pdf_path)

    if not path.exists():
        raise FileNotFoundError(f"PDF not found: {path}")

    reader = PdfReader(str(path))
    pages = []

    for page_number, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""

        if text.strip():
            pages.append({
                "text": text.strip(),
                "source": path.name,
                "page": page_number
            })

    return pages


def split_into_chunks(pages: list, chunk_size: int = 1000,
                      overlap: int = 150) -> list:
    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("Invalid chunk size or overlap.")

    chunks = []

    for page in pages:
        text = page["text"]
        start = 0

        while start < len(text):
            end = min(start + chunk_size, len(text))

            chunks.append({
                "text": text[start:end],
                "source": page["source"],
                "page": page["page"]
            })

            start += chunk_size - overlap

    return chunks
