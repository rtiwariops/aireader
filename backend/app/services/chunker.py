import uuid
from dataclasses import dataclass
from .pdf_parser import ParsedPaper, Section


@dataclass
class Chunk:
    id: str
    text: str
    embedding: list[float]
    metadata: dict


def chunk_paper(paper: ParsedPaper, paper_id: str) -> list[Chunk]:
    chunks: list[Chunk] = []

    for section in paper.sections:
        if not section.content.strip():
            continue
        chunk_id = f"{paper_id}_section_{section.name[:40].replace(' ', '_')}"
        chunks.append(Chunk(
            id=chunk_id,
            text=section.content,
            embedding=[],
            metadata={
                "paper_id": paper_id,
                "chunk_type": "section",
                "section_name": section.name,
                "page_number": section.page_start,
            },
        ))

    words = paper.full_text.split()
    chunk_size = 512
    overlap = 64
    i = 0
    window_idx = 0
    while i < len(words):
        window_words = words[i: i + chunk_size]
        text = " ".join(window_words)
        section_name = _section_for_offset(paper.sections, paper.full_text, i * 5)
        chunk_id = f"{paper_id}_window_{window_idx}"
        chunks.append(Chunk(
            id=chunk_id,
            text=text,
            embedding=[],
            metadata={
                "paper_id": paper_id,
                "chunk_type": "window",
                "section_name": section_name,
                "page_number": 0,
                "window_index": window_idx,
            },
        ))
        i += chunk_size - overlap
        window_idx += 1

    return chunks


def _section_for_offset(sections: list[Section], full_text: str, char_offset: int) -> str:
    cumulative = 0
    for section in sections:
        cumulative += len(section.content)
        if char_offset < cumulative:
            return section.name
    return sections[-1].name if sections else "Unknown"
