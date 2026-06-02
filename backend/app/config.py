from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3"
    anthropic_api_key: str = ""
    openai_api_key: str = ""
    default_provider: str = "ollama"
    data_dir: str = "./data"
    upload_dir: str = "./data/uploads"
    chroma_dir: str = "./data/chromadb"
    db_path: str = "./data/aireader.db"
    embedding_model: str = "all-MiniLM-L6-v2"
    chunk_size: int = 512
    chunk_overlap: int = 64

    class Config:
        env_file = ".env"

    def ensure_dirs(self):
        for d in [self.data_dir, self.upload_dir, self.chroma_dir]:
            Path(d).mkdir(parents=True, exist_ok=True)


settings = Settings()
settings.ensure_dirs()
