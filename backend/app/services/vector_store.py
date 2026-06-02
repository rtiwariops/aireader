import chromadb
from .chunker import Chunk
from .embedder import embed
from ..config import settings

_client: chromadb.PersistentClient | None = None


def _get_client() -> chromadb.PersistentClient:
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(path=settings.chroma_dir)
    return _client


def _collection_name(paper_id: str) -> str:
    return f"paper_{paper_id.replace('-', '_')}"


def _get_collection(paper_id: str) -> chromadb.Collection:
    return _get_client().get_or_create_collection(
        name=_collection_name(paper_id),
        metadata={"hnsw:space": "cosine"},
    )


def add_chunks(paper_id: str, chunks: list[Chunk]) -> None:
    if not chunks:
        return
    collection = _get_collection(paper_id)
    texts = [c.text for c in chunks]
    embeddings = embed(texts)
    collection.add(
        ids=[c.id for c in chunks],
        embeddings=embeddings,
        documents=texts,
        metadatas=[c.metadata for c in chunks],
    )


def query_chunks(
    paper_id: str,
    query_text: str,
    n_results: int = 8,
    chunk_type: str | None = None,
) -> list[dict]:
    collection = _get_collection(paper_id)
    query_embedding = embed([query_text])[0]
    where = {"chunk_type": chunk_type} if chunk_type else None
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results,
        where=where,
        include=["documents", "metadatas", "distances"],
    )
    output = []
    docs = results.get("documents", [[]])[0]
    metas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]
    for doc, meta, dist in zip(docs, metas, distances):
        output.append({
            "text": doc,
            "metadata": meta,
            "score": 1 - dist,
        })
    return output


def get_all_section_chunks(paper_id: str) -> list[dict]:
    collection = _get_collection(paper_id)
    results = collection.get(
        where={"chunk_type": "section"},
        include=["documents", "metadatas"],
    )
    output = []
    docs = results.get("documents") or []
    metas = results.get("metadatas") or []
    for doc, meta in zip(docs, metas):
        output.append({"text": doc, "metadata": meta})
    return output


def delete_paper_collection(paper_id: str) -> None:
    try:
        _get_client().delete_collection(_collection_name(paper_id))
    except Exception:
        pass


def count_chunks(paper_id: str) -> int:
    try:
        collection = _get_collection(paper_id)
        return collection.count()
    except Exception:
        return 0
