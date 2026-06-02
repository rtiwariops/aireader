import anthropic
from typing import AsyncGenerator
from ..config import settings

DEFAULT_MODEL = "claude-sonnet-4-6"


async def complete(
    system: str,
    user: str,
    model: str | None = None,
    stream: bool = False,
) -> AsyncGenerator[str, None] | str:
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    model = model or DEFAULT_MODEL

    system_block = [{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}]

    if stream:
        return _stream(client, model, system_block, user)
    else:
        msg = await client.messages.create(
            model=model,
            max_tokens=2048,
            system=system_block,
            messages=[{"role": "user", "content": user}],
        )
        return msg.content[0].text


async def _stream(
    client: anthropic.AsyncAnthropic,
    model: str,
    system_block: list,
    user: str,
) -> AsyncGenerator[str, None]:
    async with client.messages.stream(
        model=model,
        max_tokens=2048,
        system=system_block,
        messages=[{"role": "user", "content": user}],
    ) as stream:
        async for text in stream.text_stream:
            yield text
