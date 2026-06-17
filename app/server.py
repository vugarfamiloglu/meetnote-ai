import time
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from . import auth, db, logbus, pdf, summarize, transcribe, vault
from .config import config

DIST = Path(__file__).resolve().parent.parent / "web" / "dist"

app = FastAPI(title="MeetNote AI")


def require_auth(request: Request) -> None:
    if not auth.verify_token(request.cookies.get(auth.COOKIE, "")):
        raise HTTPException(status_code=401, detail="unauthorized")


GUARD = [Depends(require_auth)]


# ----------------------------------------------------------------- auth
@app.post("/api/login")
async def login(request: Request, response: Response):
    body = await request.json()
    if not auth.verify_passcode(body.get("passcode", "")):
        logbus.log("warn", "auth", "Rejected login — wrong passcode")
        raise HTTPException(status_code=401, detail="wrong passcode")
    response.set_cookie(auth.COOKIE, auth.make_token(), httponly=True, samesite="lax", max_age=auth.TTL)
    logbus.log("info", "auth", "Studio unlocked")
    return {"ok": True}


@app.post("/api/logout")
async def logout(response: Response):
    response.delete_cookie(auth.COOKIE)
    return {"ok": True}


@app.get("/api/session")
async def session(request: Request):
    return {"authed": auth.verify_token(request.cookies.get(auth.COOKIE, ""))}


# ----------------------------------------------------------------- dashboard
@app.get("/api/dashboard", dependencies=GUARD)
def dashboard():
    c = db.conn()
    meetings = c.execute("SELECT COUNT(*) n, COALESCE(SUM(duration_sec),0) d, COALESCE(SUM(word_count),0) w FROM meetings").fetchone()
    actions = c.execute("SELECT COUNT(*) total, COALESCE(SUM(done),0) done FROM action_items").fetchone()
    kp = c.execute("SELECT COUNT(*) n FROM key_points").fetchone()["n"]

    # 7-day trend
    trend = []
    for i in range(6, -1, -1):
        day = time.strftime("%Y-%m-%d", time.localtime(time.time() - i * 86400))
        row = c.execute(
            "SELECT COUNT(*) n, COALESCE(SUM(duration_sec),0) d FROM meetings WHERE substr(created_at,1,10)=?",
            (day,),
        ).fetchone()
        trend.append({"label": time.strftime("%a", time.localtime(time.time() - i * 86400)), "count": row["n"], "minutes": round(row["d"] / 60)})

    longest = [
        {"title": r["title"], "minutes": round((r["duration_sec"] or 0) / 60), "id": r["id"]}
        for r in c.execute("SELECT id,title,duration_sec FROM meetings ORDER BY duration_sec DESC LIMIT 5").fetchall()
    ]
    recent = [_card(db.get_meeting(r["id"])) for r in c.execute("SELECT id FROM meetings ORDER BY created_at DESC LIMIT 8").fetchall()]

    done = actions["done"] or 0
    total = actions["total"] or 0
    return {
        "stats": {
            "meetings": meetings["n"], "minutes": round(meetings["d"] / 60), "words": meetings["w"],
            "actions_total": total, "actions_open": total - done, "key_points": kp,
            "engine": "ready" if transcribe.engine_available() else "fallback",
        },
        "trend": trend,
        "action_ratio": {"done": done, "open": total - done},
        "longest": longest,
        "recent": recent,
    }


def _card(m: dict) -> dict:
    if not m:
        return {}
    kp = db.get_key_points(m["id"])
    ai = db.get_action_items(m["id"])
    return {
        "id": m["id"], "title": m["title"], "created_at": m["created_at"], "occurred_at": m["occurred_at"],
        "duration_sec": m["duration_sec"], "word_count": m["word_count"], "status": m["status"],
        "language": m["language"], "tags": m["tags"], "participants": m["participants"],
        "summary": m["summary"], "key_points": len(kp), "action_items": len(ai),
        "actions_open": sum(1 for a in ai if not a["done"]),
    }


# ----------------------------------------------------------------- meetings
@app.get("/api/meetings", dependencies=GUARD)
def list_meetings(search: str = ""):
    return [_card(m) for m in db.list_meetings(search)]


@app.get("/api/meetings/{meeting_id}", dependencies=GUARD)
def get_meeting(meeting_id: str):
    m = db.get_meeting(meeting_id)
    if not m:
        raise HTTPException(status_code=404, detail="meeting not found")
    return {"meeting": m, "key_points": db.get_key_points(meeting_id), "action_items": db.get_action_items(meeting_id)}


@app.post("/api/meetings", dependencies=GUARD)
async def create_meeting(request: Request):
    body = await request.json()
    transcript = (body.get("transcript") or "").strip()
    title = (body.get("title") or "Untitled meeting").strip()
    if not transcript:
        raise HTTPException(status_code=400, detail="transcript is required")
    mid = _persist(title, transcript, source="text",
                   occurred_at=body.get("occurred_at"), participants=body.get("participants") or [],
                   tags=body.get("tags") or [], duration=float(body.get("duration_sec") or 0), language=body.get("language") or "en")
    logbus.log("info", "note", f"Created note '{title}'")
    return get_meeting(mid)


@app.post("/api/meetings/upload", dependencies=GUARD)
async def upload_meeting(title: str = Form("Audio meeting"), file: UploadFile = File(...)):
    suffix = Path(file.filename or "audio").suffix or ".bin"
    dest = config.upload_dir / f"{db.new_id()}{suffix}"
    dest.write_bytes(await file.read())
    logbus.log("info", "upload", f"Received audio '{file.filename}'")
    result = transcribe.transcribe(str(dest))
    if not result["ok"]:
        # store as draft so the user can paste a transcript instead
        mid = _persist(title, "", source="audio", audio_filename=dest.name,
                       duration=result["duration"], language=result.get("language") or "en", status="draft")
        return JSONResponse({"meeting_id": mid, "transcribed": False, "message": result["message"]})
    mid = _persist(title, result["text"], source="audio", audio_filename=dest.name,
                   duration=result["duration"], language=result["language"])
    return JSONResponse({"meeting_id": mid, "transcribed": True, "message": ""})


def _persist(title, transcript, source, occurred_at=None, participants=None, tags=None,
             duration=0.0, language="en", audio_filename=None, status="ready") -> str:
    result = summarize.generate(transcript) if transcript else {"summary": "", "key_points": [], "action_items": [], "word_count": 0}
    mid = db.new_id()
    created = db.now_iso()
    db.insert_meeting({
        "id": mid, "title": title, "created_at": created, "occurred_at": occurred_at or created,
        "duration_sec": duration, "language": language, "source": source, "audio_filename": audio_filename,
        "transcript": transcript, "summary": result["summary"],
        "status": status if not transcript else "ready",
        "word_count": result["word_count"], "tags": tags or [], "participants": participants or [],
    })
    db.set_key_points(mid, result["key_points"])
    db.set_action_items(mid, result["action_items"])
    return mid


@app.post("/api/meetings/{meeting_id}/regenerate", dependencies=GUARD)
def regenerate(meeting_id: str):
    m = db.get_meeting(meeting_id)
    if not m:
        raise HTTPException(status_code=404, detail="meeting not found")
    result = summarize.generate(m["transcript"])
    db.update_meeting(meeting_id, {"summary": result["summary"], "word_count": result["word_count"], "status": "ready"})
    db.set_key_points(meeting_id, result["key_points"])
    db.set_action_items(meeting_id, result["action_items"])
    logbus.log("info", "ai", f"Regenerated notes for '{m['title']}'")
    return get_meeting(meeting_id)


@app.put("/api/meetings/{meeting_id}", dependencies=GUARD)
async def update_meeting(meeting_id: str, request: Request):
    m = db.get_meeting(meeting_id)
    if not m:
        raise HTTPException(status_code=404, detail="meeting not found")
    body = await request.json()
    fields = {}
    for k in ("title", "transcript", "occurred_at", "language"):
        if k in body:
            fields[k] = body[k]
    for k in ("tags", "participants"):
        if k in body:
            fields[k] = body[k]
    db.update_meeting(meeting_id, fields)
    if body.get("regenerate") and "transcript" in body:
        return regenerate(meeting_id)
    return get_meeting(meeting_id)


@app.delete("/api/meetings/{meeting_id}", dependencies=GUARD)
def delete_meeting(meeting_id: str):
    db.delete_meeting(meeting_id)
    logbus.log("info", "note", "Deleted a meeting note")
    return {"ok": True}


@app.post("/api/actions/{item_id}/toggle", dependencies=GUARD)
def toggle_action(item_id: str):
    db.toggle_action(item_id)
    return {"ok": True}


@app.get("/api/meetings/{meeting_id}/pdf", dependencies=GUARD)
def export_pdf(meeting_id: str):
    m = db.get_meeting(meeting_id)
    if not m:
        raise HTTPException(status_code=404, detail="meeting not found")
    data = pdf.build(m, db.get_key_points(meeting_id), db.get_action_items(meeting_id))
    safe = "".join(ch if ch.isalnum() else "-" for ch in m["title"])[:40] or "meeting-note"
    logbus.log("info", "export", f"Exported PDF for '{m['title']}'")
    return Response(content=data, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{safe}.pdf"'})


# ----------------------------------------------------------------- logs & settings
@app.get("/api/logs", dependencies=GUARD)
def logs(after: int = 0):
    return logbus.recent(after)


@app.get("/api/settings", dependencies=GUARD)
def get_settings():
    key = vault.decrypt(db.get_setting("openai_key_enc"))
    return {
        "openai_configured": bool(key), "openai_masked": vault.mask(key),
        "whisper_model": db.get_setting("whisper_model", config.whisper_model),
        "engine_available": transcribe.engine_available(),
    }


@app.put("/api/settings", dependencies=GUARD)
async def save_settings(request: Request):
    body = await request.json()
    if body.get("openai_key") and "•" not in body["openai_key"]:
        db.set_setting("openai_key_enc", vault.encrypt(body["openai_key"].strip()))
    if body.get("whisper_model"):
        db.set_setting("whisper_model", body["whisper_model"])
    logbus.log("info", "settings", "Updated studio settings")
    return get_settings()


# ----------------------------------------------------------------- SPA
if (DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(DIST / "assets")), name="assets")


@app.get("/{full_path:path}")
def spa(full_path: str):
    candidate = DIST / full_path
    if full_path and candidate.is_file():
        return FileResponse(str(candidate))
    return FileResponse(str(DIST / "index.html"))
