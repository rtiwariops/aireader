import os
import uuid
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from ..services import arxiv_service, pdf_parser, chunker, vector_store, paper_store

router = APIRouter(prefix="/api/v1", tags=["search"])


class ArxivResultResponse(BaseModel):
    arxiv_id: str
    title: str
    authors: list[str]
    abstract: str
    published: str
    pdf_url: str
    arxiv_url: str
    categories: list[str]


class ImportRequest(BaseModel):
    pdf_url: str
    title: str = ""
    authors: list[str] = []
    abstract: str = ""
    arxiv_id: str = ""


@router.get("/search", response_model=list[ArxivResultResponse])
async def search_papers(q: str = Query(..., min_length=2), max_results: int = Query(12, le=30)):
    try:
        results = await arxiv_service.search(q, max_results)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"arXiv search failed: {e}")
    return [ArxivResultResponse(**r.__dict__) for r in results]


@router.post("/papers/import")
async def import_paper(req: ImportRequest):
    from ..config import settings

    try:
        pdf_bytes = await arxiv_service.fetch_pdf_bytes(req.pdf_url)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch PDF: {e}")

    paper_id = str(uuid.uuid4())
    filename = f"{req.arxiv_id or paper_id}.pdf"
    file_path = os.path.join(settings.upload_dir, f"{paper_id}.pdf")

    with open(file_path, "wb") as f:
        f.write(pdf_bytes)

    try:
        parsed = pdf_parser.parse(file_path)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=422, detail=f"Failed to parse PDF: {e}")

    title = req.title or parsed.title
    authors = req.authors if req.authors else parsed.authors
    abstract = req.abstract or parsed.abstract

    chunks = chunker.chunk_paper(parsed, paper_id)
    try:
        vector_store.add_chunks(paper_id, chunks)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Failed to index paper: {e}")

    await paper_store.save_paper(
        paper_id=paper_id,
        filename=filename,
        title=title,
        authors=authors,
        abstract=abstract,
        page_count=parsed.page_count,
        section_count=len(parsed.sections),
        file_path=file_path,
    )

    return {
        "paper_id": paper_id,
        "title": title,
        "authors": authors,
        "abstract": abstract,
        "page_count": parsed.page_count,
        "section_count": len(parsed.sections),
        "chunk_count": len(chunks),
    }
