# AIReader

**Deep research paper reading, powered by AI.**

Search arXiv, upload any PDF, and get instant AI-generated summaries, ask questions, get contextual explanations, and run critical analysis — all in one clean web interface. Works fully offline with local models via Ollama, or connect to Claude or OpenAI for cloud-powered analysis.

---

## Features

- **arXiv search** — Search papers by topic, title, or author and import directly into your library
- **PDF upload** — Drag and drop any local PDF
- **Auto-summary** — TL;DR, key contributions, methodology, results, limitations, and future work
- **RAG Q&A** — Ask anything about the paper; answers are grounded in retrieved passages with source references
- **Explain any term** — Select any text in the PDF and get a contextual explanation instantly
- **Critical analysis** — AI-driven critique across six dimensions: assumptions, reproducibility, statistical validity, missing baselines, scope, and novelty
- **Offline-first** — Works fully without internet using Ollama local models (Llama 3, Mistral, Phi-3, etc.)
- **Model switcher** — Switch between Ollama, Claude, or OpenAI without leaving the reader
- **Paper library** — Revisit papers with persistent Q&A session history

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

Open [http://localhost:5173](http://localhost:5173) — search arXiv or drop in a PDF and start reading.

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

## Use Without Installing — Copy-Paste Prompts

Don't want to run the app? Copy the paper text from any PDF (Ctrl+A in a PDF viewer) and paste it with these prompts into ChatGPT, Claude, Grok, or any AI chat.

---

### Prompt 1: Full Paper Summary

```
You are an expert research paper analyst. Read the following paper and produce a structured summary:

TLDR: (2-3 sentences, accessible to a non-specialist technical reader)
KEY_CONTRIBUTIONS:
- (what is genuinely new, 3-5 bullet points)
METHODOLOGY: (what approach or method is used)
RESULTS: (key findings, quantitative where possible)
LIMITATIONS: (what the authors acknowledge, or what you observe)
FUTURE_WORK: (directions suggested or implied)

Be precise. Only use information from the paper — do not add outside knowledge.

[PASTE PAPER TEXT HERE]
```

---

### Prompt 2: Ask a Question About the Paper

```
You are a research assistant helping me understand a specific academic paper.
Answer my question using ONLY the text below. If the answer is not in the text, say so explicitly.
Cite which section your answer comes from.

Paper text:
[PASTE PAPER TEXT HERE]

My question: [YOUR QUESTION HERE]
```

---

### Prompt 3: Explain a Term or Passage

```
I am reading this research paper: "[PAPER TITLE]"

I selected this passage: "[PASTE SELECTED TEXT]"

Explain what this means in the context of this paper.
- If it is a technical term, define it
- If it is a claim or result, explain what it means and why it matters
- Keep the explanation under 150 words
- Write for someone with a graduate-level background in a related field
```

---

### Prompt 4: Critical Analysis

```
You are performing a critical analysis of this research paper.

Analyze it along this dimension: [CHOOSE ONE: assumptions / reproducibility / statistical validity / missing baselines / scope / novelty]

For your chosen dimension:
STRENGTHS:
- (what works well)
WEAKNESSES:
- (specific gaps, issues, or concerns)
VERDICT: (1-2 sentence overall assessment)

Be specific — cite sections and claims. Do not fabricate.

Paper text:
[PASTE PAPER TEXT HERE]
```

---

### Prompt 5: Compare Two Papers

```
You are a research analyst. Compare these two papers:

PAPER A: [PASTE PAPER A TEXT OR SUMMARY]
PAPER B: [PASTE PAPER B TEXT OR SUMMARY]

Compare them on:
PROBLEM: (what problem each solves)
APPROACH: (how each approaches the problem)
RESULTS: (how the results compare)
NOVELTY: (what each contributes that the other does not)
VERDICT: (which approach is stronger, and why)
```

---

## Architecture

```
backend/   Python + FastAPI
  ├── PDF parsing      PyMuPDF
  ├── arXiv search     arXiv Atom API (no key required)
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
