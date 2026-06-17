# MeetNote AI

**Turn meetings into notes.** Upload audio, transcribe it with Whisper, and get an
AI-generated summary, ranked key points, decisions, and action items — searchable,
and exportable to PDF.

MeetNote AI runs as a **single FastAPI app** that serves an embedded React studio.
The note-generation pipeline (summary, key points, action items) works **fully
offline** — no API keys, no model calls — so it's demonstrable the moment you start it.

---

## Highlights

- **Whisper transcription** — drop an audio file and the local `faster-whisper`
  engine transcribes it. When the engine isn't installed, the note is saved as a draft
  so you can paste a transcript instead — the pipeline never blocks.
- **Real AI note generation, offline** — a TextRank extractive summarizer ranks
  sentences, pulls **key points**, flags **decisions**, and detects **action items
  with their owners** (`Omar will…`, `@Nina`). Pure Python — no LLM, no model download.
- **Searchable library** — full-text search across titles, transcripts, and summaries,
  with card and resizable-table views.
- **PDF export** — a branded, sectioned PDF (summary → key points → action items →
  transcript) generated with fpdf2.
- **Action tracking** — tick off action items; the dashboard shows completion.
- **Studio dashboard** — meeting/minute/word/key-point stats, a 7-day activity area
  chart, an action-completion ring, recent notes, and longest discussions.
- **AES-256-GCM vault** — an optional OpenAI key is encrypted at rest.
- **Polished UX** — light + dark themes, signature audio waveform, highlighter-style
  key points, an in-app activity log, confirm/prompt modals, and a dog-ear
  page-fold sidebar collapse.

---

## Tech stack

| Layer        | Choice                                                             |
|--------------|-------------------------------------------------------------------|
| Backend      | **Python · FastAPI · Uvicorn**                                     |
| Transcription| **faster-whisper** (local Whisper) with a graceful fallback        |
| AI notes     | TextRank extractive summary + key-point / action-item extraction  |
| Storage      | SQLite (stdlib `sqlite3`, WAL)                                     |
| PDF          | **fpdf2** (pure Python — no system binary)                         |
| Auth         | Passcode (HMAC-SHA256) + HMAC-signed session cookie               |
| Crypto       | AES-256-GCM vault (`cryptography`)                                 |
| Frontend     | **React 18 · TypeScript · Vite 6**, served by FastAPI             |
| Charts       | Chart.js 4                                                         |
| Fonts        | Fraunces (display) · Spline Sans (UI) · JetBrains Mono             |

### Design — "Verbatim"

A warm editorial transcript studio: oat paper, ink-plum text, a coral primary, and an
amber highlighter accent. The signatures are the **audio waveform**, **highlighter-swiped
key points**, and a **dog-ear page-fold** sidebar collapse. The topbar carries a global
transcript search; headings are set in Fraunces.

---

## Getting started

### Prerequisites

- **Python 3.11+**
- **Node 18+** only to rebuild the frontend (the built SPA is committed)
- **ffmpeg** on PATH (for audio duration / Whisper)

### Run

```bash
# 1. create a venv and install deps
python -m venv .venv
.venv/Scripts/activate        # Windows  (use: source .venv/bin/activate on macOS/Linux)
pip install -r requirements.txt

# 2. (optional) rebuild the embedded SPA
cd web && npm install && npm run build && cd ..

# 3. run
python main.py
```

Open **http://localhost:8600** and sign in with the demo passcode:

```
note-the-meeting
```

On first boot the studio seeds five realistic meeting notes with extracted summaries,
key points, and action items.

> **Whisper note:** the first audio transcription downloads the chosen model
> (`base` by default) from Hugging Face. With no internet or engine, uploads save as
> drafts and you paste a transcript — the AI summary/key-point/action pipeline still runs.

### Development

```bash
# terminal 1 — API on :8600
python main.py
# terminal 2 — Vite dev server (proxies /api → :8600)
cd web && npm run dev
```

---

## Configuration

Environment variables (or a `.env` file — see `.env.example`):

| Variable          | Default            | Purpose                                   |
|-------------------|--------------------|-------------------------------------------|
| `PORT`            | `8600`             | HTTP port                                 |
| `ADMIN_PASSCODE`  | `note-the-meeting` | Studio passcode                           |
| `APP_SECRET`      | *(dev default)*    | Signs the session cookie                  |
| `WHISPER_MODEL`   | `base`             | `tiny`/`base`/`small`/`medium`/`large-v3` |
| `VAULT_KEY`       | *(auto-generated)* | base64 32-byte AES key                    |

`data/` and `.env` are gitignored and never committed.

---

## How the AI pipeline works

1. **Sentence split** the transcript.
2. **TextRank** — build a sentence-similarity graph (cosine over term frequencies) and
   run PageRank to score sentences.
3. **Summary** — top-ranked sentences, restored to reading order.
4. **Key points** — top sentences as bullets; sentences with decision cues
   (`agreed`, `decided`, `approved`) are tagged **decisions**.
5. **Action items** — sentences with action cues (`will`, `needs to`, `by Friday`,
   `follow up`), with the owner detected from `<Name> will…` / `@name` patterns.

All of this is deterministic, offline, and runs on any transcript.

---

## API reference

| Method & path                         | Description                                |
|---------------------------------------|--------------------------------------------|
| `POST /api/login` · `/logout`         | Session auth                               |
| `GET  /api/dashboard`                 | Stats, trend, recent, longest              |
| `GET  /api/meetings?search=`          | List / search notes                        |
| `POST /api/meetings`                  | Create from a pasted transcript            |
| `POST /api/meetings/upload`           | Upload audio → transcribe → summarize      |
| `GET  /api/meetings/{id}`             | Note + key points + action items           |
| `POST /api/meetings/{id}/regenerate`  | Re-run the AI pipeline                      |
| `PUT  /api/meetings/{id}`             | Edit title/transcript (optional regen)     |
| `DELETE /api/meetings/{id}`           | Delete a note                              |
| `POST /api/actions/{id}/toggle`       | Toggle an action item                      |
| `GET  /api/meetings/{id}/pdf`         | Download the PDF                           |
| `GET/PUT /api/settings`               | Whisper model + vaulted OpenAI key         |
| `GET  /api/logs?after=`               | In-app activity log                        |

---

## Project structure

```
meetnote-ai/
├── main.py                  # entry: init vault/db/seed, run uvicorn
├── requirements.txt
├── app/
│   ├── config.py            # env + .env
│   ├── db.py                # SQLite layer
│   ├── auth.py              # passcode + HMAC cookie
│   ├── vault.py             # AES-256-GCM
│   ├── transcribe.py        # faster-whisper + graceful fallback
│   ├── summarize.py         # TextRank summary + key points + actions
│   ├── pdf.py               # fpdf2 export
│   ├── logbus.py            # in-app activity log
│   ├── seed.py              # demo meetings
│   └── server.py            # FastAPI routes + SPA serving
└── web/                     # React + TypeScript + Vite "Verbatim" studio
    ├── src/pages/           # Login, Dashboard, Notes, MeetingDetail, NewNote, Logs, Settings
    └── dist/                # built SPA (served by FastAPI)
```

---

## License

Apache License 2.0 — see [LICENSE](LICENSE).
