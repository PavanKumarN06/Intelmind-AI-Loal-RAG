"""Retrieval-Augmented Generation: search chunks, then answer with Ollama."""

from __future__ import annotations

from typing import Any, Dict, List

from app import config
from app.services import ollama_client
from app.services.vector_store import vector_store

NO_DOCUMENTS_ANSWER = (
    "I don't have any document content to search yet. Please upload a PDF, TXT or DOCX "
    "file first, then ask your question again."
)
NO_MATCH_ANSWER = (
    "I could not find that information in your uploaded documents. "
    "Try rephrasing your question or upload a document that covers this topic."
)


async def answer_question(question: str) -> Dict[str, Any]:
    """Return an answer plus only the sources that were actually retrieved."""
    if vector_store.count() == 0:
        return {
            "answer": NO_DOCUMENTS_ANSWER,
            "sources": [],
            "model": config.LANGUAGE_MODEL,
            "has_context": False,
        }

    query_embedding = await ollama_client.embed_query(question)
    matches = vector_store.query(query_embedding, config.TOP_K)
    relevant = [
        match
        for match in matches
        if match["similarity"] >= config.MIN_SIMILARITY
    ]

    if not relevant:
        return {
            "answer": NO_MATCH_ANSWER,
            "sources": [],
            "model": config.LANGUAGE_MODEL,
            "has_context": False,
        }

    context_blocks: List[str] = []
    sources: List[Dict[str, Any]] = []
    for index, match in enumerate(relevant, start=1):
        metadata = match["metadata"]
        text = str(match["text"])
        context_blocks.append(
            f"[{index}] File: {metadata.get('filename', 'unknown')}, "
            f"page: {metadata.get('page', 1)}\n{text}"
        )
        sources.append(
            {
                "document_id": str(metadata.get("document_id", "")),
                "filename": str(metadata.get("filename", "unknown")),
                "page": int(metadata.get("page", 1) or 1),
                "chunk_index": int(metadata.get("chunk_index", 0) or 0),
                "similarity": round(float(match["similarity"]), 4),
                "excerpt": text[:260],
            }
        )

    answer = await ollama_client.generate_answer(question, "\n\n".join(context_blocks))
    return {
        "answer": answer,
        "sources": sources,
        "model": config.LANGUAGE_MODEL,
        "has_context": True,
    }
