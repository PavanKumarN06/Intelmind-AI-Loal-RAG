"""ChromaDB persistent vector store for document chunks."""

from __future__ import annotations

import threading
from typing import Any, Dict, List, Optional

import chromadb

from app import config


class VectorStoreError(RuntimeError):
    """Raised when the vector database cannot complete an operation."""


class VectorStore:
    """Thread-safe lazy wrapper around a persistent ChromaDB collection."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._client: Optional[Any] = None
        self._collection: Optional[Any] = None

    def collection(self) -> Any:
        with self._lock:
            if self._collection is None:
                try:
                    self._client = chromadb.PersistentClient(path=str(config.CHROMA_DIR))
                    self._collection = self._client.get_or_create_collection(
                        name=config.COLLECTION_NAME,
                        metadata={"hnsw:space": "cosine"},
                    )
                except Exception as error:  # noqa: BLE001 - surfaced as a friendly API error
                    self._client = None
                    self._collection = None
                    raise VectorStoreError(
                        f"ChromaDB could not be opened at {config.CHROMA_DIR}: {error}"
                    ) from error
            return self._collection

    def count(self) -> int:
        try:
            return int(self.collection().count())
        except VectorStoreError:
            raise
        except Exception as error:  # noqa: BLE001
            raise VectorStoreError(f"Could not count stored chunks: {error}") from error

    def add_chunks(
        self,
        document_id: str,
        texts: List[str],
        embeddings: List[List[float]],
        metadata: Dict[str, Any] | List[Dict[str, Any]],
    ) -> None:
        if len(texts) != len(embeddings) or not texts:
            raise VectorStoreError("Chunk texts and embeddings do not match.")
        metadata_list = (
            [dict(item) for item in metadata]
            if isinstance(metadata, list)
            else [dict(metadata) for _ in texts]
        )
        if len(metadata_list) != len(texts):
            raise VectorStoreError("Chunk metadata does not match the chunk count.")
        ids = [f"{document_id}:{index}" for index in range(len(texts))]
        metadatas = []
        for index, item in enumerate(metadata_list):
            if "chunk_index" not in item:
                item["chunk_index"] = index
            metadatas.append(item)

        try:
            self.collection().add(
                ids=ids,
                documents=texts,
                metadatas=metadatas,
                embeddings=embeddings,
            )
        except VectorStoreError:
            raise
        except Exception as error:  # noqa: BLE001
            raise VectorStoreError(f"Could not store document chunks: {error}") from error

    def query(self, embedding: List[float], top_k: int) -> List[Dict[str, Any]]:
        """Return the most similar chunks with cosine similarity scores."""
        total = self.count()
        if total == 0:
            return []
        try:
            results = self.collection().query(
                query_embeddings=[embedding],
                n_results=min(top_k, total),
                include=["documents", "metadatas", "distances"],
            )
        except VectorStoreError:
            raise
        except Exception as error:  # noqa: BLE001
            raise VectorStoreError(f"Could not search the vector database: {error}") from error

        documents = (results.get("documents") or [[]])[0] or []
        metadatas = (results.get("metadatas") or [[]])[0] or []
        distances = (results.get("distances") or [[]])[0] or []

        matches: List[Dict[str, Any]] = []
        for text, metadata, distance in zip(documents, metadatas, distances):
            if not text or not isinstance(metadata, dict):
                continue
            try:
                similarity = 1.0 - float(distance)
            except (TypeError, ValueError):
                continue
            matches.append(
                {"text": text, "metadata": metadata, "similarity": similarity}
            )
        return matches

    def delete_document(self, document_id: str) -> None:
        try:
            self.collection().delete(where={"document_id": document_id})
        except VectorStoreError:
            raise
        except Exception as error:  # noqa: BLE001
            raise VectorStoreError(f"Could not delete document vectors: {error}") from error

    def health(self) -> Dict[str, Any]:
        try:
            chunks = self.count()
            return {
                "connected": True,
                "collection": config.COLLECTION_NAME,
                "chunks": chunks,
                "message": f"ChromaDB is ready with {chunks} indexed chunks.",
            }
        except Exception as error:  # noqa: BLE001 - status endpoint must be resilient
            return {
                "connected": False,
                "collection": config.COLLECTION_NAME,
                "chunks": 0,
                "message": f"ChromaDB is unavailable: {error}",
            }


vector_store = VectorStore()
