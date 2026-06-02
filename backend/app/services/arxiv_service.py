import httpx
import xml.etree.ElementTree as ET
import re
from dataclasses import dataclass

ARXIV_API = "https://export.arxiv.org/api/query"
NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "arxiv": "http://arxiv.org/schemas/atom",
}


@dataclass
class ArxivResult:
    arxiv_id: str
    title: str
    authors: list[str]
    abstract: str
    published: str
    pdf_url: str
    arxiv_url: str
    categories: list[str]


def _parse_id(raw: str) -> str:
    # e.g. http://arxiv.org/abs/2310.06825v1 → 2310.06825
    match = re.search(r"arxiv\.org/abs/([^\s/]+?)(?:v\d+)?$", raw)
    return match.group(1) if match else raw.split("/")[-1]


def _parse_feed(xml_text: str) -> list[ArxivResult]:
    root = ET.fromstring(xml_text)
    results = []
    for entry in root.findall("atom:entry", NS):
        raw_id = entry.findtext("atom:id", default="", namespaces=NS)
        arxiv_id = _parse_id(raw_id)
        title = (entry.findtext("atom:title", default="", namespaces=NS) or "").strip().replace("\n", " ")
        abstract = (entry.findtext("atom:summary", default="", namespaces=NS) or "").strip().replace("\n", " ")
        published = (entry.findtext("atom:published", default="", namespaces=NS) or "")[:10]
        authors = [
            a.findtext("atom:name", default="", namespaces=NS)
            for a in entry.findall("atom:author", NS)
        ]
        categories = [
            cat.get("term", "")
            for cat in entry.findall("atom:category", NS)
        ]
        pdf_url = f"https://arxiv.org/pdf/{arxiv_id}.pdf"
        arxiv_url = f"https://arxiv.org/abs/{arxiv_id}"
        results.append(ArxivResult(
            arxiv_id=arxiv_id,
            title=title,
            authors=authors,
            abstract=abstract,
            published=published,
            pdf_url=pdf_url,
            arxiv_url=arxiv_url,
            categories=categories,
        ))
    return results


async def search(query: str, max_results: int = 12) -> list[ArxivResult]:
    params = {
        "search_query": f"all:{query}",
        "max_results": max_results,
        "sortBy": "relevance",
        "sortOrder": "descending",
    }
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(ARXIV_API, params=params)
        resp.raise_for_status()
    return _parse_feed(resp.text)


async def fetch_by_id(arxiv_id: str) -> ArxivResult | None:
    clean = _parse_id(arxiv_id) if "arxiv.org" in arxiv_id else arxiv_id
    params = {"id_list": clean, "max_results": 1}
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(ARXIV_API, params=params)
        resp.raise_for_status()
    results = _parse_feed(resp.text)
    return results[0] if results else None


async def fetch_pdf_bytes(pdf_url: str) -> bytes:
    async with httpx.AsyncClient(timeout=120, follow_redirects=True) as client:
        resp = await client.get(pdf_url, headers={"User-Agent": "AIReader/1.0"})
        resp.raise_for_status()
        return resp.content
