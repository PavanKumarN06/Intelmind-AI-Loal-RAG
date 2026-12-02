from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from app.models.schemas import ChatRequest, ChatResponse, ChatSource
from app.services import ollama_client, rag
from app.services.vector_store import VectorStoreError

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Chat"])


@router.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    """Answer a question using retrieved document context and local Ollama."""
    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Please enter a question.")

    try:
        result = await rag.answer_question(question)
    except ollama_client.OllamaError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except VectorStoreError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except Exception as error:  # noqa: BLE001 - avoid leaking internal details
        logger.exception("Chat request failed")
        raise HTTPException(
            status_code=500,
            detail="The AI could not answer right now. Please try again.",
        ) from error

    return ChatResponse(
        answer=result["answer"],
        sources=[ChatSource(**source) for source in result["sources"]],
        model=result["model"],
        has_context=result["has_context"],
    )
