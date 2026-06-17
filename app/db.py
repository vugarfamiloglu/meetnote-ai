import json
import sqlite3
import threading
import time
import uuid
from typing import Dict, List, Optional

from .config import config

_lock = threading.Lock()
_conn: Optional[sqlite3.Connection] = None


def new_id() -> str:
    return uuid.uuid4().hex[:12]


def now_iso() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def conn() -> sqlite3.Connection:
    global _conn
    if _conn is None:
        _conn = sqlite3.connect(str(config.data_dir / "meetnote.db"), check_same_thread=False)
        _conn.row_factory = sqlite3.Row
        _conn.execute("PRAGMA journal_mode=WAL")
    return _conn


def init() -> None:
    c = conn()
    c.executescript(
        """
        CREATE TABLE IF NOT EXISTS meetings (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            created_at TEXT NOT NULL,
            occurred_at TEXT,
            duration_sec REAL DEFAULT 0,
            language TEXT DEFAULT 'en',
            source TEXT DEFAULT 'text',
            audio_filename TEXT,
            transcript TEXT DEFAULT '',
            summary TEXT DEFAULT '',
            status TEXT DEFAULT 'ready',
            word_count INTEGER DEFAULT 0,
            tags TEXT DEFAULT '[]',
            participants TEXT DEFAULT '[]'
        );
        CREATE TABLE IF NOT EXISTS key_points (
            id TEXT PRIMARY KEY,
            meeting_id TEXT NOT NULL,
            text TEXT NOT NULL,
            rank INTEGER DEFAULT 0,
            kind TEXT DEFAULT 'point'
        );
        CREATE TABLE IF NOT EXISTS action_items (
            id TEXT PRIMARY KEY,
            meeting_id TEXT NOT NULL,
            text TEXT NOT NULL,
            owner TEXT DEFAULT '',
            done INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
        """
    )
    c.commit()


def _row(r: sqlite3.Row) -> Dict:
    d = dict(r)
    if "tags" in d:
        d["tags"] = json.loads(d["tags"] or "[]")
    if "participants" in d:
        d["participants"] = json.loads(d["participants"] or "[]")
    return d


# ---- meetings ----

def insert_meeting(m: Dict) -> None:
    with _lock:
        conn().execute(
            """INSERT INTO meetings
            (id,title,created_at,occurred_at,duration_sec,language,source,audio_filename,transcript,summary,status,word_count,tags,participants)
            VALUES (:id,:title,:created_at,:occurred_at,:duration_sec,:language,:source,:audio_filename,:transcript,:summary,:status,:word_count,:tags,:participants)""",
            {
                **m,
                "tags": json.dumps(m.get("tags", [])),
                "participants": json.dumps(m.get("participants", [])),
            },
        )
        conn().commit()


def update_meeting(meeting_id: str, fields: Dict) -> None:
    if not fields:
        return
    sets, params = [], {"id": meeting_id}
    for k, v in fields.items():
        if k in ("tags", "participants"):
            v = json.dumps(v)
        sets.append(f"{k}=:{k}")
        params[k] = v
    with _lock:
        conn().execute(f"UPDATE meetings SET {', '.join(sets)} WHERE id=:id", params)
        conn().commit()


def get_meeting(meeting_id: str) -> Optional[Dict]:
    r = conn().execute("SELECT * FROM meetings WHERE id=?", (meeting_id,)).fetchone()
    return _row(r) if r else None


def list_meetings(search: str = "") -> List[Dict]:
    if search:
        like = f"%{search.lower()}%"
        rows = conn().execute(
            "SELECT * FROM meetings WHERE lower(title) LIKE ? OR lower(transcript) LIKE ? OR lower(summary) LIKE ? ORDER BY created_at DESC",
            (like, like, like),
        ).fetchall()
    else:
        rows = conn().execute("SELECT * FROM meetings ORDER BY created_at DESC").fetchall()
    return [_row(r) for r in rows]


def delete_meeting(meeting_id: str) -> None:
    with _lock:
        c = conn()
        c.execute("DELETE FROM meetings WHERE id=?", (meeting_id,))
        c.execute("DELETE FROM key_points WHERE meeting_id=?", (meeting_id,))
        c.execute("DELETE FROM action_items WHERE meeting_id=?", (meeting_id,))
        c.commit()


# ---- key points & action items ----

def set_key_points(meeting_id: str, points: List[Dict]) -> None:
    with _lock:
        c = conn()
        c.execute("DELETE FROM key_points WHERE meeting_id=?", (meeting_id,))
        for i, p in enumerate(points):
            c.execute(
                "INSERT INTO key_points (id,meeting_id,text,rank,kind) VALUES (?,?,?,?,?)",
                (new_id(), meeting_id, p["text"], i, p.get("kind", "point")),
            )
        c.commit()


def get_key_points(meeting_id: str) -> List[Dict]:
    rows = conn().execute("SELECT * FROM key_points WHERE meeting_id=? ORDER BY rank", (meeting_id,)).fetchall()
    return [dict(r) for r in rows]


def set_action_items(meeting_id: str, items: List[Dict]) -> None:
    with _lock:
        c = conn()
        c.execute("DELETE FROM action_items WHERE meeting_id=?", (meeting_id,))
        for it in items:
            c.execute(
                "INSERT INTO action_items (id,meeting_id,text,owner,done) VALUES (?,?,?,?,?)",
                (new_id(), meeting_id, it["text"], it.get("owner", ""), int(it.get("done", 0))),
            )
        c.commit()


def get_action_items(meeting_id: str) -> List[Dict]:
    rows = conn().execute("SELECT * FROM action_items WHERE meeting_id=?", (meeting_id,)).fetchall()
    return [dict(r) for r in rows]


def toggle_action(item_id: str) -> None:
    with _lock:
        conn().execute("UPDATE action_items SET done = 1 - done WHERE id=?", (item_id,))
        conn().commit()


def count_meetings() -> int:
    return conn().execute("SELECT COUNT(*) c FROM meetings").fetchone()["c"]


# ---- settings ----

def get_setting(key: str, default: str = "") -> str:
    r = conn().execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return r["value"] if r else default


def set_setting(key: str, value: str) -> None:
    with _lock:
        conn().execute("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=?", (key, value, value))
        conn().commit()
