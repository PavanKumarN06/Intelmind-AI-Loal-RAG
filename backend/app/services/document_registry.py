"""Small JSON registry describing uploaded documents.

Embeddings live in ChromaDB; this file only stores display metadata such as
filename, size and chunk count. Writes are atomic and protected by a lock.
"""

from __future__ import annotations

import json
import os
import tempfile
import threading
from typing import Any, Dict, List, Optional

from app import config


class DocumentRegistry:
    def __init__(self, path) -> None:
        self.path = path
        self._lock = threading.RLock()

    def _read(self) -> List[Dict[str, Any]]:
        if not self.path.exists():
            return []
        try:
            with self.path.open("r", encoding="utf-8") as handle:
                data = json.load(handle)
            return data if isinstance(data, list) else []
        except (OSError, ValueError):
            return []

    def _write(self, entries: List[Dict[str, Any]]) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        descriptor, temporary_name = tempfile.mkstemp(
            prefix="documents-", suffix=".json", dir=str(self.path.parent)
        )
        try:
            with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
                json.dump(entries, handle, indent=2, ensure_ascii=False)
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(temporary_name, self.path)
        except Exception:
            if os.path.exists(temporary_name):
                os.unlink(temporary_name)
            raise

    def list(self) -> List[Dict[str, Any]]:
        with self._lock:
            entries = self._read()
        return sorted(entries, key=lambda item: str(item.get("uploaded_at", "")), reverse=True)

    def get(self, document_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            for entry in self._read():
                if entry.get("id") == document_id:
                    return entry
        return None

    def get_by_hash(self, sha256: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            for entry in self._read():
                if entry.get("sha256") == sha256:
                    return entry
        return None

    def add(self, entry: Dict[str, Any]) -> None:
        with self._lock:
            entries = [item for item in self._read() if item.get("id") != entry.get("id")]
            entries.append(entry)
            self._write(entries)

    def delete(self, document_id: str) -> bool:
        with self._lock:
            entries = self._read()
            remaining = [item for item in entries if item.get("id") != document_id]
            if len(remaining) == len(entries):
                return False
            self._write(remaining)
            return True

    def count(self) -> int:
        with self._lock:
            return len(self._read())


document_registry = DocumentRegistry(config.REGISTRY_FILE)
