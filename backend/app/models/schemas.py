from __future__ import annotations

from typing import List

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)


class ChatSource(BaseModel):
    document_id: str
    filename: str
    page: int
    chunk_index: int
    similarity: float
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[ChatSource]
    model: str
    has_context: bool


class DocumentInfo(BaseModel):
    id: str
    filename: str
    size_bytes: int
    file_type: str
    uploaded_at: str
    chunk_count: int
    page_count: int
    sha256: str


class DeleteResponse(BaseModel):
    message: str


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class OllamaStatus(BaseModel):
    connected: bool
    url: str
    language_model: str
    embedding_model: str
    language_model_available: bool
    embedding_model_available: bool
    available_models: List[str]
    message: str


class ChromaStatus(BaseModel):
    connected: bool
    collection: str
    chunks: int
    documents: int
    message: str


class BackendStatus(BaseModel):
    connected: bool
    url: str
    message: str


class StatusResponse(BaseModel):
    backend: BackendStatus
    ollama: OllamaStatus
    chroma: ChromaStatus
