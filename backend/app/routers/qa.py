import json
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from ..services import vector_store, paper_store, llm_router, prompts
from ..models.schemas import QARequest

router = APIRouter(prefix="/api/v1/papers", tags=["qa"])


@router.post("/{paper_id}/qa/stream")
async def qa_stream(paper_id: str, req: QARequest):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    chunks = vector_store.query_chunks(paper_id, req.question, n_results=8, chunk_type="window")
    sources = [
        {
            "text": c["text"][:300],
            "section": c["metadata"].get("section_name", ""),
            "page": c["metadata"].get("page_number", 0),
            "score": round(c["score"], 3),
        }
        for c in chunks
    ]

    context = "\n\n".join(
        f"[{c['metadata'].get('section_name', '')}]\n{c['text']}"
        for c in chunks
    )
    system = prompts.qa_prompt(paper["title"] or "", context)
    session_id = await paper_store.get_or_create_session(paper_id, req.session_id)

    async def event_stream():
        yield f"data: {json.dumps({'event': 'sources', 'sources': sources, 'session_id': session_id})}\n\n"

        full_answer = []
        result = await llm_router.complete(
            system=system,
            user=req.question,
            provider=req.provider,
            model=req.model,
            stream=True,
        )
        async for token in result:
            full_answer.append(token)
            yield f"data: {json.dumps({'event': 'token', 'token': token})}\n\n"

        answer_text = "".join(full_answer)
        await paper_store.append_session_turn(session_id, {
            "role": "user",
            "content": req.question,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
        await paper_store.append_session_turn(session_id, {
            "role": "assistant",
            "content": answer_text,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "sources": sources,
        })
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.get("/{paper_id}/sessions")
async def list_sessions(paper_id: str):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    return await paper_store.list_sessions(paper_id)


@router.get("/{paper_id}/sessions/{session_id}")
async def get_session(paper_id: str, session_id: str):
    session = await paper_store.get_session(session_id)
    if not session or session["paper_id"] != paper_id:
        raise HTTPException(status_code=404, detail="Session not found")
    return session
