"""Local embedding with BGE-M3 (dense vectors, 1024 dimensions, cosine similarity).

The model is loaded once, on first use, from the local Hugging Face cache; after the
first download no network access is needed. Vectors are L2-normalised so cosine
similarity equals the dot product.
"""

from __future__ import annotations

import threading
from typing import Protocol, Sequence

from .config import Settings


class Embedder(Protocol):
    dimension: int

    def embed_documents(self, texts: Sequence[str]) -> list[list[float]]: ...

    def embed_query(self, text: str) -> list[float]: ...


class SentenceTransformerEmbedder:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._model = None
        self._lock = threading.Lock()
        self.dimension = settings.embedding_dimension

    def _load(self):
        if self._model is None:
            with self._lock:
                if self._model is None:
                    from sentence_transformers import SentenceTransformer

                    model = SentenceTransformer(
                        self._settings.embedding_model, device=self._settings.embedding_device
                    )
                    actual = model.get_sentence_embedding_dimension()
                    if actual != self.dimension:
                        raise RuntimeError(
                            f"{self._settings.embedding_model} produces {actual}-dimensional vectors, "
                            f"but the database column expects {self.dimension}"
                        )
                    self._model = model
        return self._model

    def embed_documents(self, texts: Sequence[str]) -> list[list[float]]:
        if not texts:
            return []
        vectors = self._load().encode(
            list(texts),
            batch_size=self._settings.embedding_batch_size,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return [vector.tolist() for vector in vectors]

    def embed_query(self, text: str) -> list[float]:
        # BGE-M3 needs no query instruction prefix (unlike BGE v1.5 models).
        return self.embed_documents([text])[0]
