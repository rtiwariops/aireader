from pydantic import BaseModel
from enum import Enum
from typing import Optional


class LLMProvider(str, Enum):
    ollama = "ollama"
    claude = "claude"
    openai = "openai"


class PaperUploadResponse(BaseModel):
    paper_id: str
    title: str
    authors: list[str]
    abstract: str
    page_count: int
    section_count: int
    chunk_count: int


class PaperMeta(BaseModel):
    paper_id: str
    filename: str
    title: str
    authors: list[str]
    abstract: str
    page_count: int
    section_count: int
    upload_time: str


class SectionMeta(BaseModel):
    name: str
    char_count: int


class PaperDetail(BaseModel):
    paper_id: str
    title: str
    authors: list[str]
    abstract: str
    page_count: int
    sections: list[SectionMeta]


class PaperSummary(BaseModel):
    tldr: str
    key_contributions: list[str]
    methodology: str
    results: str
    limitations: str
    future_work: str


class QARequest(BaseModel):
    question: str
    provider: LLMProvider = LLMProvider.ollama
    model: Optional[str] = None
    session_id: Optional[str] = None


class AnalyzeRequest(BaseModel):
    provider: LLMProvider = LLMProvider.ollama
    model: Optional[str] = None


class ExplainRequest(BaseModel):
    selected_text: str
    surrounding_context: str = ""
    provider: LLMProvider = LLMProvider.ollama
    model: Optional[str] = None


class CriticalRequest(BaseModel):
    dimension: str
    provider: LLMProvider = LLMProvider.ollama
    model: Optional[str] = None


class ChunkResult(BaseModel):
    text: str
    section: str
    page: int
    score: float


class QATurn(BaseModel):
    role: str
    content: str
    timestamp: str
    sources: Optional[list[ChunkResult]] = None


class SessionMeta(BaseModel):
    session_id: str
    paper_id: str
    created_at: str
    turn_count: int


class ConfigResponse(BaseModel):
    ollama_available: bool
    ollama_models: list[str]
    claude_configured: bool
    openai_configured: bool
    default_provider: str
