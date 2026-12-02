from __future__ import annotations

from fastapi import APIRouter

from app import config
from app.models.schemas import (
    BackendStatus,
    ChromaStatus,
    HealthResponse,
    OllamaStatus,
    StatusResponse,
)
from app.services import ollama_client
from app.services.document_registry import document_registry
from app.services.vector_store import vector_store

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["System"])
async def health() -> HealthResponse:
    return HealthResponse(status="ok", service="IntelliMind AI API", version="1.0.0")


@router.get("/api/status", response_model=StatusResponse, tags=["System"])
async def status() -> StatusResponse:
    ollama = await ollama_client.check_connection()
    chroma = vector_store.health()
    chroma["documents"] = document_registry.count()

    return StatusResponse(
        backend=BackendStatus(
            connected=True,
            url="this FastAPI server",
            message="The backend is responding to requests.",
        ),
        ollama=OllamaStatus(**ollama),
        chroma=ChromaStatus(**chroma),
    )
