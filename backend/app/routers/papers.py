import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from ..services import pdf_parser, chunker, vector_store, paper_store
from ..models.schemas import PaperUploadResponse, PaperMeta, PaperDetail, SectionMeta
from ..config import settings

router = APIRouter(prefix="/api/v1/papers", tags=["papers"])


@router.post("/upload", response_model=PaperUploadResponse)
async def upload_paper(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    paper_id = str(uuid.uuid4())
    file_path = os.path.join(settings.upload_dir, f"{paper_id}.pdf")

    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        parsed = pdf_parser.parse(file_path)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=422, detail=f"Failed to parse PDF: {e}")

    chunks = chunker.chunk_paper(parsed, paper_id)

    try:
        vector_store.add_chunks(paper_id, chunks)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Failed to index paper: {e}")

    await paper_store.save_paper(
        paper_id=paper_id,
        filename=file.filename,
        title=parsed.title,
        authors=parsed.authors,
        abstract=parsed.abstract,
        page_count=parsed.page_count,
        section_count=len(parsed.sections),
        file_path=file_path,
    )

    return PaperUploadResponse(
        paper_id=paper_id,
        title=parsed.title,
        authors=parsed.authors,
        abstract=parsed.abstract,
        page_count=parsed.page_count,
        section_count=len(parsed.sections),
        chunk_count=len(chunks),
    )


@router.get("", response_model=list[PaperMeta])
async def list_papers():
    papers = await paper_store.list_papers()
    return [
        PaperMeta(
            paper_id=p["id"],
            filename=p["filename"],
            title=p["title"] or "Untitled",
            authors=p["authors"],
            abstract=p["abstract"] or "",
            page_count=p["page_count"] or 0,
            section_count=p["section_count"] or 0,
            upload_time=p["upload_time"] or "",
        )
        for p in papers
    ]


@router.get("/{paper_id}", response_model=PaperDetail)
async def get_paper(paper_id: str):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    sections = vector_store.get_all_section_chunks(paper_id)
    section_metas = [
        SectionMeta(name=s["metadata"].get("section_name", ""), char_count=len(s["text"]))
        for s in sections
    ]
    return PaperDetail(
        paper_id=paper_id,
        title=paper["title"] or "Untitled",
        authors=paper["authors"],
        abstract=paper["abstract"] or "",
        page_count=paper["page_count"] or 0,
        sections=section_metas,
    )


@router.get("/{paper_id}/file")
async def serve_paper_file(paper_id: str):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    file_path = paper.get("file_path", "")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="PDF file not found")
    return FileResponse(file_path, media_type="application/pdf")


@router.delete("/{paper_id}")
async def delete_paper(paper_id: str):
    paper = await paper_store.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    vector_store.delete_paper_collection(paper_id)
    file_path = paper.get("file_path", "")
    if file_path and os.path.exists(file_path):
        os.remove(file_path)
    await paper_store.delete_paper(paper_id)
    return {"deleted": paper_id}
