import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from ..services import vector_store, paper_store, llm_router, prompts
from ..models.schemas import AnalyzeRequest, ExplainRequest, CriticalRequest

router = APIRouter(prefix="/api/v1/papers", tags=["analysis"])


@router.post("/{paper_id}/analyze")
async def analyze_paper(paper_id: str, req: AnalyzeRequest):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    sections = vector_store.get_all_section_chunks(paper_id)
    context = "\n\n".join(
        f"## {s['metadata'].get('section_name', 'Section')}\n{s['text']}"
        for s in sections
    )
    user_content = context[:12000]
    system = prompts.auto_summary_prompt(paper["title"] or "")

    async def event_stream():
        result = await llm_router.complete(
            system=system,
            user=user_content,
            provider=req.provider,
            model=req.model,
            stream=True,
        )
        async for token in result:
            yield f"data: {json.dumps({'token': token})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.post("/{paper_id}/explain-term")
async def explain_term(paper_id: str, req: ExplainRequest):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    system = prompts.explain_term_prompt(
        paper["title"] or "",
        req.selected_text,
        req.surrounding_context,
    )
    result = await llm_router.complete(
        system=system,
        user=req.selected_text,
        provider=req.provider,
        model=req.model,
        stream=False,
    )
    return {"explanation": result}


@router.post("/{paper_id}/critical")
async def critical_analysis(paper_id: str, req: CriticalRequest):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    if req.dimension not in prompts.DIMENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown dimension. Valid: {prompts.DIMENSIONS}",
        )

    chunks = vector_store.query_chunks(paper_id, req.dimension, n_results=6)
    context = "\n\n".join(
        f"[{c['metadata'].get('section_name', '')}]\n{c['text']}"
        for c in chunks
    )
    system = prompts.critical_analysis_prompt(paper["title"] or "", req.dimension, context)

    async def event_stream():
        result = await llm_router.complete(
            system=system,
            user=f"Analyze the paper along the '{req.dimension}' dimension.",
            provider=req.provider,
            model=req.model,
            stream=True,
        )
        async for token in result:
            yield f"data: {json.dumps({'token': token})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
