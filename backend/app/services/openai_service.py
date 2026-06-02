from openai import AsyncOpenAI
from typing import AsyncGenerator
from ..config import settings

DEFAULT_MODEL = "gpt-4o"


async def complete(
    system: str,
    user: str,
    model: str | None = None,
    stream: bool = False,
) -> AsyncGenerator[str, None] | str:
    client = AsyncOpenAI(api_key=settings.openai_api_key)
    model = model or DEFAULT_MODEL

    if stream:
        return _stream(client, model, system, user)
    else:
        resp = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            max_tokens=2048,
            temperature=0.1,
        )
        return resp.choices[0].message.content or ""


async def _stream(
    client: AsyncOpenAI,
    model: str,
    system: str,
    user: str,
) -> AsyncGenerator[str, None]:
    stream = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        max_tokens=2048,
        temperature=0.1,
        stream=True,
    )
    async for chunk in stream:
        token = chunk.choices[0].delta.content
        if token:
            yield token
