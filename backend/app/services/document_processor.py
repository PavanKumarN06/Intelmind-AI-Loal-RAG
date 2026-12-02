"""File validation, text extraction and chunking."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Tuple

from app import config
from app.services import ollama_client
from app.services.vector_store import VectorStoreError, vector_store


class DocumentProcessingError(RuntimeError):
    """Raised for unsupported or unreadable document content."""


def sanitize_filename(filename: str) -> str:
    """Keep only the base name and remove characters unsafe for display/storage."""
    base = Path(filename.replace("\\", "/")).name
    base = "".join(
        character
        for character in base
        if unicodedata.category(character)[0] != "C" and character not in '<>:"|?*'
    ).strip(" .")
    if not base:
        return "document"
    return base[:120]


def file_extension(filename: str) -> str:
    return Path(sanitize_filename(filename)).suffix.lower()


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _clean_text(text: str) -> str:
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_pdf(path: Path) -> Tuple[List[Tuple[int, str]], int]:
    try:
        from pypdf import PdfReader
    except ImportError as error:  # pragma: no cover - dependency is required
        raise DocumentProcessingError("PDF support is not installed (pip install pypdf).") from error

    try:
        reader = PdfReader(str(path))
        pages: List[Tuple[int, str]] = []
        for number, page in enumerate(reader.pages, start=1):
            text = _clean_text(page.extract_text() or "")
            if text:
                pages.append((number, text))
        return pages, len(reader.pages)
    except DocumentProcessingError:
        raise
    except Exception as error:
        raise DocumentProcessingError(
            "This PDF could not be read. It may be password-protected or damaged."
        ) from error


def extract_txt(path: Path) -> Tuple[List[Tuple[int, str]], int]:
    try:
        raw = path.read_bytes()
    except OSError as error:
        raise DocumentProcessingError("The text file could not be read.") from error

    text = ""
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    text = _clean_text(text)
    return ([(1, text)] if text else []), 1


def extract_docx(path: Path) -> Tuple[List[Tuple[int, str]], int]:
    try:
        from docx import Document
    except ImportError as error:  # pragma: no cover - dependency is required
        raise DocumentProcessingError(
            "Word support is not installed (pip install python-docx)."
        ) from error

    try:
        document = Document(str(path))
        parts: List[str] = [paragraph.text for paragraph in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                parts.append(" | ".join(cell.text for cell in row.cells))
        text = _clean_text("\n".join(parts))
    except Exception as error:
        raise DocumentProcessingError(
            "This Word file could not be read. It may be damaged or use an old .doc format."
        ) from error
    return ([(1, text)] if text else []), 1


def split_text(text: str) -> List[str]:
    """Split on word boundaries into overlapping chunks."""
    normalized = re.sub(r"\s+", " ", text).strip()
    if not normalized:
        return []

    size = max(200, config.CHUNK_SIZE)
    overlap = min(max(0, config.CHUNK_OVERLAP), size // 2)
    chunks: List[str] = []
    start = 0

    while start < len(normalized):
        end = min(start + size, len(normalized))
        if end < len(normalized):
            boundary = normalized.rfind(" ", start + size // 2, end)
            if boundary > start:
                end = boundary

        chunk = normalized[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(normalized):
            break

        next_start = max(start + 1, end - overlap)
        space = normalized.find(" ", next_start, end)
        if space != -1:
            next_start = space + 1
        start = next_start

    return chunks


async def process_document(
    path: Path,
    filename: str,
    extension: str,
    document_id: str,
) -> Dict[str, Any]:
    """Extract text, embed chunks and persist them in ChromaDB."""
    if extension == ".pdf":
        pages, page_count = extract_pdf(path)
    elif extension == ".txt":
        pages, page_count = extract_txt(path)
    elif extension == ".docx":
        pages, page_count = extract_docx(path)
    else:
        raise DocumentProcessingError("This file type is not supported.")

    chunks: List[str] = []
    chunk_pages: List[int] = []
    for page_number, text in pages:
        for piece in split_text(text):
            chunks.append(piece)
            chunk_pages.append(page_number)

    if not chunks:
        raise DocumentProcessingError(
            "No readable text was found in this file. Scanned PDFs need OCR first."
        )
    if len(chunks) > config.MAX_CHUNKS_PER_DOCUMENT:
        raise DocumentProcessingError(
            f"This file would create {len(chunks)} chunks, above the "
            f"{config.MAX_CHUNKS_PER_DOCUMENT} chunk limit. Try a smaller document."
        )

    embeddings = await ollama_client.embed_texts(chunks)

    metadata_base = {
        "document_id": document_id,
        "filename": filename,
        "file_type": extension.lstrip("."),
    }
    all_metadata = [
        {**metadata_base, "page": page, "chunk_index": index}
        for index, page in enumerate(chunk_pages)
    ]
    try:
        for start in range(0, len(chunks), config.EMBEDDING_BATCH_SIZE):
            stop = min(start + config.EMBEDDING_BATCH_SIZE, len(chunks))
            vector_store.add_chunks(
                document_id=document_id,
                texts=chunks[start:stop],
                embeddings=embeddings[start:stop],
                metadata=all_metadata[start:stop],
            )
    except VectorStoreError:
        # Avoid leaving half-indexed chunks behind if storage fails mid-way.
        vector_store.delete_document(document_id)
        raise

    return {
        "chunk_count": len(chunks),
        "page_count": page_count,
    }
