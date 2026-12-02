# IntelliMind AI — Windows installation guide (beginner friendly)

This guide assumes you are using **Windows 10 or 11** and PowerShell. Copy each command, paste it into PowerShell, and press Enter. You need two PowerShell windows open at the same time when the app is running: one for the backend and one for the frontend.

> Everything runs locally. You do not need an OpenAI key, a credit card or an internet connection after the downloads are finished.

---

## Step 1 — Install Python

1. Open <https://www.python.org/downloads/windows/> and download the latest Python 3.11+ installer.
2. Run the installer.
3. **Important:** tick **“Add Python to PATH”** at the bottom of the first screen.
4. Click **Install Now**.
5. Close the installer, open a new PowerShell window and check:

```powershell
python --version
```

You should see something like `Python 3.12.4`. If `python` is not recognised, try `py --version`.

---

## Step 2 — Install Node.js

1. Open <https://nodejs.org/> and download the **LTS** version.
2. Run the installer and click **Next** through the default options.
3. Open a new PowerShell window and check:

```powershell
node --version
npm --version
```

You should see version numbers (for example `v22.11.0` and `10.9.0`).

---

## Step 3 — Install Ollama

1. Open <https://ollama.com/download> and download **Ollama for Windows**.
2. Run the installer. After installation, Ollama starts automatically and its icon appears in the system tray (bottom-right corner).
3. Check that it is running by opening <http://localhost:11434> in a browser. You should see `Ollama is running`.

> Keep Ollama running in the background whenever you use IntelliMind AI.

---

## Step 4 — Download the AI models

In PowerShell, run these two commands. They download the models to your computer (about 2–3 GB total), so this may take a few minutes.

```powershell
ollama pull llama3.2:3b
ollama pull nomic-embed-text
```

Check that both are installed:

```powershell
ollama list
```

You should see `llama3.2:3b` and `nomic-embed-text` in the list.

---

## Step 5 — Open the project folder

In PowerShell, go to the folder that contains this `README.md` file. Replace the path below with your actual folder path:

```powershell
cd "C:\Users\YourName\Documents\Default Project"
```

Check the structure:

```powershell
dir
```

You should see `backend`, `frontend`, `README.md` and `WINDOWS_INSTALL.md`.

---

## Step 6 — Install backend dependencies

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

If PowerShell blocks the activation command, run this once and then activate again:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
.\.venv\Scripts\Activate.ps1
```

When the virtual environment is active, the prompt starts with `(.venv)`.

---

## Step 7 — Install frontend dependencies

Open a **second** PowerShell window and run:

```powershell
cd "C:\Users\YourName\Documents\Default Project\frontend"
npm install
```

This downloads Next.js, React, Tailwind CSS and the icon library.

---

## Step 8 — Start the backend

In the **first** PowerShell window (the one with `(.venv)` active), run:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

You should see:

```text
Uvicorn running on http://127.0.0.1:8000
Application startup complete
```

Test it in a browser: <http://localhost:8000/health> should show `{"status":"ok",...}`.
Interactive API documentation: <http://localhost:8000/docs>.

Leave this window open.

---

## Step 9 — Start the frontend

In the **second** PowerShell window, run:

```powershell
cd "C:\Users\YourName\Documents\Default Project\frontend"
npm run dev
```

You should see:

```text
Ready on http://localhost:3000
```

Open <http://localhost:3000> in your browser.

---

## Step 10 — Test document upload

1. Use the included sample file at `frontend\public\sample-notes.txt`, or create your own `notes.txt` with a few paragraphs about a topic you know.
2. In IntelliMind AI, click **My Documents** in the sidebar.
3. Drag the file into the upload area or click **Browse files**.
4. Watch the progress bar. You will see “Uploading…” then “Extracting text and creating embeddings…”.
5. When it finishes, the file appears in the document list with its chunk count and page count.
6. Try uploading the same file again. You should receive a friendly duplicate message.

You can also use a PDF or DOCX file. Scanned image-only PDFs have no readable text and cannot be used unless you OCR them first.

---

## Step 11 — Test AI chat

1. Click **AI Chat** in the sidebar.
2. Ask a question that is answered in your uploaded document. If you used the sample file, ask “What is the Capybara Project about?”
3. Wait for the loading animation. The answer appears with source chips showing the filename, page number and match strength.
4. Ask something completely unrelated. The assistant should say it could not find that information in your documents and show no sources.
5. Click **Settings** to confirm Ollama, ChromaDB, both models and the backend are shown as connected. Use **Refresh status** any time.

---

## Stopping and restarting the app

- Press `Ctrl + C` in each PowerShell window to stop the servers.
- To start again later: start Ollama, then repeat **Step 8** and **Step 9**.
- Your documents and vector index are saved in `backend/data/`, so they remain available after a restart.

---

## Common problems

| Problem | Solution |
| --- | --- |
| `python` is not recognised | Reinstall Python with “Add Python to PATH” checked, or use `py -m venv .venv` |
| PowerShell refuses script activation | Run the `Set-ExecutionPolicy` command from Step 6 |
| `npm` is not recognised | Reinstall Node.js LTS and open a new PowerShell window |
| Settings shows Ollama offline | Start the Ollama app and click Refresh status |
| Settings shows a model missing | Run the two `ollama pull` commands from Step 4 |
| Upload says Ollama is not reachable | The backend needs Ollama running while embeddings are created |
| Port 3000 or 8000 is busy | Stop the other program, or run `uvicorn app.main:app --reload --port 8001` and set `NEXT_PUBLIC_API_URL=http://localhost:8001` in `frontend/.env.local` |

You are now running a complete local AI knowledge assistant — no cloud API required.
