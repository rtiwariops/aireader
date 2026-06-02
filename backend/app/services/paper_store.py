import aiosqlite
import json
import uuid
from datetime import datetime, timezone
from ..config import settings


async def _db() -> aiosqlite.Connection:
    conn = await aiosqlite.connect(settings.db_path)
    conn.row_factory = aiosqlite.Row
    return conn


async def init_db() -> None:
    async with await _db() as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS papers (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                title TEXT,
                authors TEXT,
                abstract TEXT,
                page_count INTEGER,
                section_count INTEGER,
                upload_time TEXT,
                file_path TEXT
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                paper_id TEXT REFERENCES papers(id),
                created_at TEXT,
                chat_history TEXT
            )
        """)
        await db.commit()


async def save_paper(
    paper_id: str,
    filename: str,
    title: str,
    authors: list[str],
    abstract: str,
    page_count: int,
    section_count: int,
    file_path: str,
) -> None:
    async with await _db() as db:
        await db.execute(
            """INSERT INTO papers (id, filename, title, authors, abstract,
               page_count, section_count, upload_time, file_path)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                paper_id,
                filename,
                title,
                json.dumps(authors),
                abstract,
                page_count,
                section_count,
                datetime.now(timezone.utc).isoformat(),
                file_path,
            ),
        )
        await db.commit()


async def get_paper(paper_id: str) -> dict | None:
    async with await _db() as db:
        row = await db.execute_fetchall(
            "SELECT * FROM papers WHERE id = ?", (paper_id,)
        )
        if not row:
            return None
        r = dict(row[0])
        r["authors"] = json.loads(r["authors"] or "[]")
        return r


async def list_papers() -> list[dict]:
    async with await _db() as db:
        rows = await db.execute_fetchall("SELECT * FROM papers ORDER BY upload_time DESC")
        result = []
        for row in rows:
            r = dict(row)
            r["authors"] = json.loads(r["authors"] or "[]")
            result.append(r)
        return result


async def delete_paper(paper_id: str) -> None:
    async with await _db() as db:
        await db.execute("DELETE FROM sessions WHERE paper_id = ?", (paper_id,))
        await db.execute("DELETE FROM papers WHERE id = ?", (paper_id,))
        await db.commit()


async def get_or_create_session(paper_id: str, session_id: str | None) -> str:
    if session_id:
        async with await _db() as db:
            rows = await db.execute_fetchall("SELECT id FROM sessions WHERE id = ?", (session_id,))
            if rows:
                return session_id
    sid = str(uuid.uuid4())
    async with await _db() as db:
        await db.execute(
            "INSERT INTO sessions (id, paper_id, created_at, chat_history) VALUES (?, ?, ?, ?)",
            (sid, paper_id, datetime.now(timezone.utc).isoformat(), json.dumps([])),
        )
        await db.commit()
    return sid


async def append_session_turn(session_id: str, turn: dict) -> None:
    async with await _db() as db:
        rows = await db.execute_fetchall(
            "SELECT chat_history FROM sessions WHERE id = ?", (session_id,)
        )
        if not rows:
            return
        history = json.loads(rows[0]["chat_history"] or "[]")
        history.append(turn)
        await db.execute(
            "UPDATE sessions SET chat_history = ? WHERE id = ?",
            (json.dumps(history), session_id),
        )
        await db.commit()


async def list_sessions(paper_id: str) -> list[dict]:
    async with await _db() as db:
        rows = await db.execute_fetchall(
            "SELECT id, paper_id, created_at, chat_history FROM sessions WHERE paper_id = ? ORDER BY created_at DESC",
            (paper_id,),
        )
        result = []
        for row in rows:
            history = json.loads(row["chat_history"] or "[]")
            result.append({
                "session_id": row["id"],
                "paper_id": row["paper_id"],
                "created_at": row["created_at"],
                "turn_count": len(history),
            })
        return result


async def get_session(session_id: str) -> dict | None:
    async with await _db() as db:
        rows = await db.execute_fetchall(
            "SELECT * FROM sessions WHERE id = ?", (session_id,)
        )
        if not rows:
            return None
        r = dict(rows[0])
        r["chat_history"] = json.loads(r["chat_history"] or "[]")
        return r
