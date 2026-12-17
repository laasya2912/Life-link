import faiss
import numpy as np
import pickle
from pathlib import Path


class VectorDatabase:
    def __init__(self):
        self.index = None
        self.chunks = []

    def build_index(self, embeddings, chunks):
        if len(chunks) == 0:
            raise ValueError("No document chunks provided.")

        vectors = np.asarray(embeddings, dtype="float32")

        if vectors.ndim != 2 or len(vectors) != len(chunks):
            raise ValueError("Embeddings and chunks do not match.")

        dimension = vectors.shape[1]

        self.index = faiss.IndexFlatIP(dimension)
        self.index.add(vectors)
        self.chunks = chunks

        return self.index.ntotal

    def save_index(self, directory="medical_knowledge/vector_store"):
        if self.index is None:
            raise ValueError("No index available to save.")

        path = Path(directory)
        path.mkdir(parents=True, exist_ok=True)

        faiss.write_index(self.index, str(path / "medical.index"))

        with open(path / "chunks.pkl", "wb") as file:
            pickle.dump(self.chunks, file)

        return True

    def load_index(self, directory="medical_knowledge/vector_store"):
        path = Path(directory)
        index_file = path / "medical.index"
        chunks_file = path / "chunks.pkl"

        if not index_file.exists() or not chunks_file.exists():
            return False

        index = faiss.read_index(str(index_file))

        with open(chunks_file, "rb") as file:
            chunks = pickle.load(file)

        if index.ntotal != len(chunks):
            raise ValueError("Saved index and chunks do not match.")

        self.index = index
        self.chunks = chunks

        return True

    def search(self, query_embedding, top_k=3):
        if self.index is None:
            raise ValueError("Vector database is not built.")

        query_vector = np.asarray(
            query_embedding, dtype="float32"
        ).reshape(1, -1)

        scores, indices = self.index.search(
            query_vector, min(top_k, self.index.ntotal)
        )

        results = []

        for score, index in zip(scores[0], indices[0]):
            if index >= 0:
                result = self.chunks[index].copy()
                result["score"] = float(score)
                results.append(result)

        return results
