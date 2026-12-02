"""Small async client for the local Ollama server.

All requests go to OLLAMA_URL (default http://127.0.0.1:11434). No API key and
no cloud service is used anywhere in this project.
"""

from __future__ import annotations

import math
from typing import Any, Dict, List

import httpx

from app import config

SYSTEM_PROMPT = """You are IntelliMind AI, a careful assistant that answers questions ONLY from the numbered document excerpts provided by the retrieval system.

Rules:
1. Use only the information in the excerpts below. Do not use outside knowledge.
2. If the excerpts do not contain enough information, answer exactly: "I could not find that information in your uploaded documents." You may then suggest uploading a relevant document or asking a different question.
3. Cite the excerpt numbers you used, for example [1] or [2], next to the relevant statements.
4. Never invent document names, page numbers, quotes or facts.
5. Be concise, natural and helpful. Answer in the same language as the user's question.
"""


class OllamaError(RuntimeError):
    """Raised when Ollama is unreachable, missing a model or returns bad data."""


def _connection_message(error: Exception) -> str:
    if isinstance(error, httpx.ConnectError):
        return (
            "Ollama is not reachable at " + config.OLLAMA_URL + ". "
            "Start the Ollama app and try again."
        )
    if isinstance(error, httpx.TimeoutException):
        return "Ollama took too long to respond. Try again in a moment."
    return f"Could not contact Ollama at {config.OLLAMA_URL}: {error}"


def _response_error(response: httpx.Response, action: str) -> str:
    detail = ""
    try:
        payload = response.json()
        if isinstance(payload, dict):
            detail = str(payload.get("error") or payload.get("message") or "")
    except ValueError:
        detail = response.text[:200].strip()

    if response.status_code == 404:
        return f"Ollama could not find the {action}. {detail}".strip()
    return f"Ollama returned an error while {action} ({response.status_code}). {detail}".strip()


async def check_connection() -> Dict[str, Any]:
    """Return a status dictionary; this function never raises."""
    try:
        async with httpx.AsyncClient(timeout=config.HEALTH_TIMEOUT_SECONDS) as client:
            response = await client.get(f"{config.OLLAMA_URL}/api/tags")
            response.raise_for_status()
            payload = response.json()
    except Exception as error:  # noqa: BLE001 - status endpoint must be resilient
        return {
            "connected": False,
            "url": config.OLLAMA_URL,
            "language_model": config.LANGUAGE_MODEL,
            "embedding_model": config.EMBEDDING_MODEL,
            "language_model_available": False,
            "embedding_model_available": False,
            "available_models": [],
            "message": _connection_message(error),
        }

    available_models = [
        str(model.get("name", ""))
        for model in payload.get("models", [])
        if isinstance(model, dict) and model.get("name")
    ]
    language_available = any(
        name == config.LANGUAGE_MODEL or name.startswith(f"{config.LANGUAGE_MODEL}:")
        for name in available_models
    )
    embedding_available = any(
        name == config.EMBEDDING_MODEL
        or name.startswith(f"{config.EMBEDDING_MODEL}:")
        for name in available_models
    )

    if language_available and embedding_available:
        message = "Ollama is running and both required models are installed."
    elif not available_models:
        message = (
            "Ollama is running but no models are installed. Run: ollama pull "
            f"{config.LANGUAGE_MODEL} and ollama pull {config.EMBEDDING_MODEL}"
        )
    else:
        missing: List[str] = []
        if not language_available:
            missing.append(f"ollama pull {config.LANGUAGE_MODEL}")
        if not embedding_available:
            missing.append(f"ollama pull {config.EMBEDDING_MODEL}")
        message = "Ollama is running but a required model is missing. Run: " + " and ".join(missing)

    return {
        "connected": True,
        "url": config.OLLAMA_URL,
        "language_model": config.LANGUAGE_MODEL,
        "embedding_model": config.EMBEDDING_MODEL,
        "language_model_available": language_available,
        "embedding_model_available": embedding_available,
        "available_models": available_models,
        "message": message,
    }


def _validate_vector(value: Any) -> List[float]:
    if not isinstance(value, list) or len(value) == 0:
        raise OllamaError("Ollama returned an empty embedding. Check the embedding model.")
    try:
        vector = [float(item) for item in value]
    except (TypeError, ValueError) as error:
        raise OllamaError("Ollama returned an invalid embedding.") from error
    if not all(math.isfinite(item) for item in vector):
        raise OllamaError("Ollama returned an invalid embedding (non-finite number).")
    return vector


async def _embed_one(text: str, client: httpx.AsyncClient) -> List[float]:
    """Use the modern /api/embed endpoint, with a fallback for older Ollama."""
    try:
        response = await client.post(
            f"{config.OLLAMA_URL}/api/embed",
            json={"model": config.EMBEDDING_MODEL, "input": text},
        )
        if response.status_code == 404:
            response = await client.post(
                f"{config.OLLAMA_URL}/api/embeddings",
                json={"model": config.EMBEDDING_MODEL, "prompt": text},
            )
    except Exception as error:  # noqa: BLE001 - converted to a friendly API error
        raise OllamaError(_connection_message(error)) from error

    if response.status_code >= 400:
        raise OllamaError(
            _response_error(response, f"embedding model '{config.EMBEDDING_MODEL}'")
        )

    try:
        payload = response.json()
    except ValueError as error:
        raise OllamaError("Ollama returned a non-JSON embedding response.") from error

    if not isinstance(payload, dict):
        raise OllamaError("Ollama returned an unexpected embedding response.")

    if "embeddings" in payload:
        embeddings = payload["embeddings"]
        if not isinstance(embeddings, list) or len(embeddings) == 0:
            raise OllamaError("Ollama returned no embeddings.")
        return _validate_vector(embeddings[0])

    return _validate_vector(payload.get("embedding"))


async def embed_texts(texts: List[str]) -> List[List[float]]:
    """Generate one embedding per text using nomic-embed-text."""
    if not texts:
        return []
    vectors: List[List[float]] = []
    async with httpx.AsyncClient(timeout=config.OLLAMA_TIMEOUT_SECONDS) as client:
        for text in texts:
            vectors.append(await _embed_one(text, client))
    return vectors


async def embed_query(question: str) -> List[float]:
    vectors = await embed_texts([question])
    return vectors[0]


async def generate_answer(question: str, context: str) -> str:
    """Generate a grounded answer with llama3.2:3b."""
    user_content = (
        "Document excerpts:\n"
        f"{context}\n\n"
        f"Question: {question}\n\n"
        "Answer using only the excerpts above and include source numbers."
    )
    payload = {
        "model": config.LANGUAGE_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
        ],
        "stream": False,
        "options": {"temperature": 0.2},
    }

    try:
        async with httpx.AsyncClient(timeout=config.OLLAMA_TIMEOUT_SECONDS) as client:
            response = await client.post(f"{config.OLLAMA_URL}/api/chat", json=payload)
    except Exception as error:  # noqa: BLE001 - converted to a friendly API error
        raise OllamaError(_connection_message(error)) from error

    if response.status_code >= 400:
        raise OllamaError(
            _response_error(response, f"language model '{config.LANGUAGE_MODEL}'")
        )

    try:
        payload_response = response.json()
    except ValueError as error:
        raise OllamaError("Ollama returned a non-JSON chat response.") from error

    if not isinstance(payload_response, dict):
        raise OllamaError("Ollama returned an unexpected chat response.")

    message = payload_response.get("message")
    content = ""
    if isinstance(message, dict):
        content = str(message.get("content") or "")
    if not content:
        content = str(payload_response.get("response") or "")

    answer = content.strip()
    if not answer:
        raise OllamaError("Ollama returned an empty answer. Please try again.")
    return answer
