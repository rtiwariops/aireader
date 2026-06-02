from typing import AsyncGenerator
from . import ollama_service, claude_service, openai_service
from ..config import settings


async def complete(
    system: str,
    user: str,
    provider: str | None = None,
    model: str | None = None,
    stream: bool = False,
) -> AsyncGenerator[str, None] | str:
    provider = provider or settings.default_provider

    if provider == "ollama":
        return await ollama_service.complete(system, user, model, stream)
    elif provider == "claude":
        return await claude_service.complete(system, user, model, stream)
    elif provider == "openai":
        return await openai_service.complete(system, user, model, stream)
    else:
        raise ValueError(f"Unknown provider: {provider}")
