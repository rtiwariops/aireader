import fitz
import re
import statistics
from dataclasses import dataclass, field


@dataclass
class Section:
    name: str
    content: str
    page_start: int


@dataclass
class ParsedPaper:
    title: str
    authors: list[str]
    abstract: str
    sections: list[Section]
    full_text: str
    page_count: int


def parse(pdf_path: str) -> ParsedPaper:
    doc = fitz.open(pdf_path)
    page_count = len(doc)

    blocks_by_page: list[list[dict]] = []
    for page in doc:
        blocks_by_page.append(page.get_text("dict")["blocks"])

    title, authors, abstract, sections, full_text = _extract_structure(blocks_by_page, page_count)
    doc.close()

    return ParsedPaper(
        title=title,
        authors=authors,
        abstract=abstract,
        sections=sections,
        full_text=full_text,
        page_count=page_count,
    )


def _extract_structure(
    blocks_by_page: list[list[dict]], page_count: int
) -> tuple[str, list[str], str, list[Section], str]:
    all_spans = []
    for page_idx, blocks in enumerate(blocks_by_page):
        for block in blocks:
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                for span in line.get("spans", []):
                    all_spans.append({"text": span["text"].strip(), "size": span["size"], "page": page_idx})

    font_sizes = [s["size"] for s in all_spans if s["text"]]
    if not font_sizes:
        return "Unknown", [], "", [], ""

    median_size = statistics.median(font_sizes)
    header_threshold = median_size * 1.2

    title = _find_title(all_spans, median_size)
    authors = _find_authors(all_spans, median_size)

    flat_text_lines: list[tuple[str, int, float]] = []
    for page_idx, blocks in enumerate(blocks_by_page):
        for block in blocks:
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                line_text = " ".join(s["text"].strip() for s in line.get("spans", []) if s["text"].strip())
                if not line_text:
                    continue
                max_size = max((s["size"] for s in line.get("spans", []) if s["text"].strip()), default=0)
                flat_text_lines.append((line_text, page_idx, max_size))

    sections, abstract = _segment_sections(flat_text_lines, header_threshold, median_size)
    full_text = "\n".join(line for line, _, _ in flat_text_lines)

    return title, authors, abstract, sections, full_text


def _find_title(spans: list[dict], median_size: float) -> str:
    candidates = [s for s in spans[:30] if s["size"] > median_size * 1.3 and len(s["text"]) > 5]
    if candidates:
        largest = max(candidates, key=lambda s: s["size"])
        return largest["text"]
    for span in spans[:20]:
        if len(span["text"]) > 20:
            return span["text"]
    return "Untitled Paper"


def _find_authors(spans: list[dict], median_size: float) -> list[str]:
    author_spans = [
        s for s in spans[1:40]
        if abs(s["size"] - median_size) < 2
        and len(s["text"]) > 3
        and not s["text"].startswith("http")
        and not re.match(r"^\d", s["text"])
    ]
    raw = ", ".join(s["text"] for s in author_spans[:5])
    if not raw:
        return []
    parts = re.split(r",\s*|\s+and\s+", raw)
    return [p.strip() for p in parts if len(p.strip()) > 2][:8]


def _segment_sections(
    lines: list[tuple[str, int, float]], header_threshold: float, median_size: float
) -> tuple[list[Section], str]:
    KNOWN_HEADERS = {
        "abstract", "introduction", "related work", "background",
        "methodology", "method", "methods", "approach", "model",
        "experiments", "experiment", "experimental setup", "evaluation",
        "results", "discussion", "conclusion", "conclusions",
        "future work", "acknowledgements", "acknowledgments", "references",
    }

    sections: list[Section] = []
    current_name = "Preamble"
    current_lines: list[str] = []
    current_page = 0
    abstract = ""

    def flush():
        nonlocal current_name, current_lines, current_page
        content = "\n".join(current_lines).strip()
        if content:
            sections.append(Section(name=current_name, content=content, page_start=current_page))
        current_lines = []

    for text, page, size in lines:
        is_header = (
            size >= header_threshold
            and len(text.split()) <= 12
            and not text.endswith(".")
            and len(text) > 2
        ) or text.lower().strip().rstrip(".").rstrip(":") in KNOWN_HEADERS

        if is_header:
            flush()
            current_name = text.strip().rstrip(":").rstrip(".")
            current_page = page
        else:
            current_lines.append(text)

    flush()

    for section in sections:
        if "abstract" in section.name.lower():
            abstract = section.content
            break

    if not abstract and sections:
        abstract = sections[0].content[:500]

    return sections, abstract
