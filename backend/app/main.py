"""FastAPI entry point for IntelliMind AI."""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import config
from app.routes import chat, documents, system

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")

app = FastAPI(
    title="IntelliMind AI API",
    version="1.0.0",
    description="Local RAG API powered by FastAPI, ChromaDB and Ollama.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(system.router)
app.include_router(documents.router)
app.include_router(chat.router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, error: RequestValidationError) -> JSONResponse:
    """Return simple, friendly validation messages to the frontend."""
    messages = []
    for item in error.errors():
        location = ".".join(str(part) for part in item.get("loc", []))
        messages.append(f"{location}: {item.get('msg', 'Invalid value')}")
    return JSONResponse(
        status_code=422,
        content={"detail": "; ".join(messages) or "Invalid request."},
    )


@app.get("/", tags=["System"])
async def root() -> dict[str, str]:
    return {
        "name": "IntelliMind AI API",
        "docs": "/docs",
        "health": "/health",
    }
