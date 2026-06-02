# AIReader

**Deep research paper reading, powered by AI.**

Upload any PDF research paper and get instant AI-generated summaries, ask questions, get contextual explanations, and run critical analysis — all in one clean web interface. Works fully offline with local models via Ollama, or connect to Claude or OpenAI for cloud-powered analysis.

---

## Features

- **Auto-summary** — TL;DR, key contributions, methodology, results, limitations, and future work generated on upload
- **RAG Q&A** — Ask anything about the paper; answers are grounded in retrieved passages with source references
- **Explain any term** — Select any text in the PDF and get a contextual explanation instantly
- **Critical analysis** — AI-driven critique across six dimensions: assumptions, reproducibility, statistical validity, missing baselines, scope, and novelty
- **Offline-first** — Works fully without internet using Ollama local models (Llama 3, Mistral, Phi-3, etc.)
- **Model switcher** — Switch between Ollama, Claude, or OpenAI without leaving the reader
- **Paper library** — Upload and revisit multiple papers with persistent Q&A sessions

---

## Quick Start (Local)

**Prerequisites:** Python 3.11+, Node.js 18+, [Ollama](https://ollama.ai) (for offline mode)

```bash
# 1. Clone the repo
git clone https://github.com/rtiwariops/aireader.git
cd aireader

# 2. Pull a local model (skip if using Claude/OpenAI only)
ollama pull llama3

# 3. Start the backend
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                               # optionally add API keys
uvicorn app.main:app --reload --port 8000

# 4. Start the frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — drop in a PDF and start reading.

---

## Configuration

Copy `backend/.env.example` to `backend/.env` and edit:

```env
# Local model via Ollama (default, no API key needed)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3

# Cloud models (optional)
ANTHROPIC_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here

# Which provider to use by default
DEFAULT_PROVIDER=ollama
```

The app works with **Ollama only** — no API keys required. Cloud providers are opt-in.

---

## Docker Compose

```bash
cp backend/.env.example .env   # edit to add API keys if desired
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

Ollama must be running on your host. On Linux, the compose file uses `host-gateway` to reach it automatically.

---

## Supported Ollama Models

Any model available via `ollama pull` works. Recommended:

| Model | Size | Notes |
|-------|------|-------|
| `llama3` | 8B | Good general quality |
| `mistral` | 7B | Fast, strong reasoning |
| `phi3` | 3.8B | Lightweight, good for low-RAM setups |
| `llama3:70b` | 70B | Best quality, requires 40GB+ RAM |

---

## Architecture

```
backend/   Python + FastAPI
  ├── PDF parsing      PyMuPDF
  ├── Embeddings       sentence-transformers (all-MiniLM-L6-v2, local)
  ├── Vector store     ChromaDB (local file-based)
  ├── Metadata store   SQLite
  └── LLM routing      Ollama / Anthropic SDK / OpenAI SDK

frontend/  React + Vite + TypeScript
  ├── PDF viewer       react-pdf
  ├── State            Zustand
  └── Routing          react-router-dom
```

---

## Contributing

Contributions are welcome. Please open an issue first for significant changes.

1. Fork the repo
2. Create a feature branch
3. Submit a pull request

---

## License

MIT
