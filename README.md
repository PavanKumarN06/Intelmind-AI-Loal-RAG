# IntelliMind AI

**Your Knowledge. Your AI. One Smart Platform.**

IntelliMind AI is a local, private knowledge assistant. Upload PDF, TXT or DOCX documents, ask questions in plain English, and get AI answers grounded in your own files. Every part of the AI pipeline runs on your machine — there are no paid APIs, no OpenAI keys and no cloud dependencies.

## What is inside

| Folder | Technology | Purpose |
| --- | --- | --- |
| `frontend/` | Next.js 14, TypeScript, Tailwind CSS, Lucide React | Dark SaaS dashboard, chat, document manager and settings |
| `backend/` | Python, FastAPI, Uvicorn, PyPDF, python-docx | File validation, text extraction, chunking and API routes |
| `backend/data/` | ChromaDB (persistent) | Local vector store with embeddings and metadata |
| Ollama | `llama3.2:3b`, `nomic-embed-text` | Local language model and local embeddings |

## How it works (RAG)

1. A document is uploaded and validated (type, size, empty file, duplicate hash).
2. Text is extracted from PDF/TXT/DOCX and split into overlapping chunks.
3. `nomic-embed-text` creates an embedding for every chunk through Ollama.
4. Chunks, embeddings and metadata (document ID, filename, page, chunk index) are stored in ChromaDB.
5. A question is converted to an embedding with the **same** model.
6. ChromaDB returns the most semantically similar chunks.
7. If no chunk passes the similarity threshold, the app says so instead of inventing an answer.
8. Otherwise the chunks become context for `llama3.2:3b`, which generates the answer.
9. The UI displays the answer plus the real document, page and match strength used.

## Quick start (Windows)

See **[WINDOWS_INSTALL.md](WINDOWS_INSTALL.md)** for a beginner-friendly, command-by-command guide.

Short version, in two terminals:

```powershell
# Terminal 1 — backend
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

```powershell
# Terminal 2 — frontend
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>. Backend docs are at <http://localhost:8000/docs>.

Before uploading, install the models:

```powershell
ollama pull llama3.2:3b
ollama pull nomic-embed-text
```

Keep the Ollama app running in the background.

## API routes

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/health` | Backend health check |
| `GET` | `/api/status` | Ollama, model, ChromaDB and backend status |
| `POST` | `/api/upload` | Upload PDF/TXT/DOCX (multipart field name: `file`) |
| `GET` | `/api/documents` | List uploaded documents with chunk counts |
| `DELETE` | `/api/documents/{document_id}` | Delete a document and its vectors |
| `POST` | `/api/chat` | `{ "question": "..." }` → answer with sources |

Example chat request:

```powershell
curl -X POST http://localhost:8000/api/chat -H "Content-Type: application/json" -d "{\"question\":\"What is this document about?\"}"
```

## Configuration

Backend settings are read from environment variables; defaults are in `backend/app/config.py` and examples in `backend/.env.example`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Local Ollama address |
| `OLLAMA_MODEL` | `llama3.2:3b` | Language model |
| `OLLAMA_EMBEDDING_MODEL` | `nomic-embed-text` | Embedding model (index + search) |
| `INTELLIMIND_DATA_DIR` | `backend/data` | Uploads, registry and ChromaDB storage |
| `MAX_FILE_SIZE_MB` | `20` | Upload limit |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | `1000` / `150` | Text chunking |
| `TOP_K` | `5` | Number of chunks retrieved |
| `MIN_SIMILARITY` | `0.25` | Minimum cosine similarity for usable context |
| `CORS_ORIGINS` | localhost:3000, 127.0.0.1:3000 | Allowed frontend origins |

Frontend: copy `frontend/.env.local.example` to `frontend/.env.local` only if the backend runs somewhere other than `http://localhost:8000`.

## Security and reliability notes

- Only `.pdf`, `.txt` and `.docx` extensions are accepted; file names are sanitized and uploads are never executed.
- Uploads above 20 MB, empty files and duplicate SHA-256 hashes are rejected with friendly messages.
- Temporary upload files are deleted after processing, even when processing fails.
- CORS is limited to local development origins by default.
- No secrets, keys or personal data are required. All data stays in `backend/data/`.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Dashboard says Ollama offline | Start the Ollama app; check Settings → Refresh status |
| Model shows “Not installed” | Run `ollama pull llama3.2:3b` and `ollama pull nomic-embed-text` |
| Backend offline in the UI | Start Uvicorn from the `backend` folder |
| Upload says “No readable text” | The PDF is likely a scan; OCR it first |
| Empty or weak answers | Lower `MIN_SIMILARITY` slightly, upload more relevant files, or ask a more specific question |
| Port already in use | Stop the other program or run Uvicorn with `--port 8001` and set `NEXT_PUBLIC_API_URL` accordingly |

## Sample file for a quick test

A ready-to-use `frontend/public/sample-notes.txt` file is included. Upload it and ask “What is the Capybara Project about?” to see a grounded answer with a source chip.

## Verification checklist

- [ ] `uvicorn app.main:app --reload` starts without import errors
- [ ] `GET /health` returns `ok`
- [ ] `GET /api/status` reports Ollama and ChromaDB
- [ ] Embedding generation works (upload succeeds)
- [ ] ChromaDB files appear under `backend/data/chroma/` and survive a restart
- [ ] PDF upload extracts text and reports chunk count
- [ ] Semantic search returns real sources for a relevant question
- [ ] An unrelated question returns the “could not find” message with no sources
- [ ] Document deletion removes the entry and its chunks
- [ ] Frontend dashboard, chat, documents and settings load without console errors
