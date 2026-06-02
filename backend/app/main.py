from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .services import paper_store, ollama_service
from .routers import papers, analysis, qa, search
from .config import settings
from .models.schemas import ConfigResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    await paper_store.init_db()
    yield


app = FastAPI(title="AIReader", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(papers.router)
app.include_router(analysis.router)
app.include_router(qa.router)
app.include_router(search.router)


@app.get("/api/v1/config", response_model=ConfigResponse)
async def get_config():
    available = await ollama_service.is_available()
    models = await ollama_service.list_models() if available else []
    return ConfigResponse(
        ollama_available=available,
        ollama_models=models,
        claude_configured=bool(settings.anthropic_api_key),
        openai_configured=bool(settings.openai_api_key),
        default_provider=settings.default_provider,
    )


@app.get("/api/v1/models/ollama")
async def list_ollama_models():
    return {"models": await ollama_service.list_models()}


@app.get("/health")
async def health():
    return {"status": "ok"}
