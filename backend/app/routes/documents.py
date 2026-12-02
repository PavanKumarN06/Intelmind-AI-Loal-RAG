from __future__ import annotations

import hashlib
import logging
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile

from app import config
from app.models.schemas import DeleteResponse, DocumentInfo
from app.services import document_processor, ollama_client
from app.services.document_registry import document_registry
from app.services.vector_store import VectorStoreError, vector_store

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Documents"])


def _validate_upload(filename: str, content: bytes) -> str:
    extension = document_processor.file_extension(filename)
    if extension not in config.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a PDF, TXT or DOCX file.",
        )
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="This file is empty.")
    if len(content) > config.MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"The file is larger than the {config.MAX_FILE_SIZE_MB} MB limit.",
        )
    return extension


@router.post("/api/upload", response_model=DocumentInfo)
async def upload_document(file: UploadFile = File(...)) -> DocumentInfo:
    """Receive, validate, extract, embed and index an uploaded document."""
    original_name = file.filename or "document"
    content = await file.read(config.MAX_FILE_SIZE_BYTES + 1)
    extension = _validate_upload(original_name, content)

    sha256 = hashlib.sha256(content).hexdigest()
    existing = document_registry.get_by_hash(sha256)
    if existing:
        raise HTTPException(
            status_code=409,
            detail=(
                "This file has already been uploaded as "
                f"'{existing.get('filename', 'a document')}'. No duplicate was created."
            ),
        )

    safe_name = document_processor.sanitize_filename(original_name)
    document_id = str(uuid.uuid4())
    temporary_path: Path | None = None

    try:
        with tempfile.NamedTemporaryFile(
            mode="wb",
            suffix=extension,
            prefix="intellimind-",
            dir=config.UPLOAD_DIR,
            delete=False,
        ) as handle:
            handle.write(content)
            temporary_path = Path(handle.name)

        result = await document_processor.process_document(
            path=temporary_path,
            filename=safe_name,
            extension=extension,
            document_id=document_id,
        )

        entry = {
            "id": document_id,
            "filename": safe_name,
            "size_bytes": len(content),
            "file_type": extension.lstrip("."),
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
            "chunk_count": result["chunk_count"],
            "page_count": result["page_count"],
            "sha256": sha256,
        }
        document_registry.add(entry)
        return DocumentInfo(**entry)

    except HTTPException:
        raise
    except document_processor.DocumentProcessingError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except ollama_client.OllamaError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except VectorStoreError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except Exception as error:  # noqa: BLE001 - avoid leaking internal details
        logger.exception("Document upload failed")
        raise HTTPException(
            status_code=500,
            detail="The document could not be processed. Please try again.",
        ) from error
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


@router.get("/api/documents", response_model=list[DocumentInfo])
async def list_documents() -> list[DocumentInfo]:
    return [DocumentInfo(**entry) for entry in document_registry.list()]


@router.delete("/api/documents/{document_id}", response_model=DeleteResponse)
async def delete_document(document_id: str) -> DeleteResponse:
    existing = document_registry.get(document_id)
    if not existing:
        raise HTTPException(status_code=404, detail="This document was not found.")

    try:
        vector_store.delete_document(document_id)
    except VectorStoreError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    document_registry.delete(document_id)
    return DeleteResponse(
        message=f"'{existing.get('filename', 'Document')}' and its vectors were deleted."
    )
