import faiss
import numpy as np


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
