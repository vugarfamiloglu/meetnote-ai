"""Speech-to-text via faster-whisper when available, with a graceful fallback.

Real transcription requires the `faster-whisper` package and a one-time model
download. When the engine or model is unavailable (offline, not installed), the
caller still gets the audio duration and a clear status, and the paste-transcript
path keeps the note pipeline fully usable."""
import json
import subprocess
from typing import Dict, Optional

from . import logbus
from .config import config

_model = None
_model_failed = False


def audio_duration(path: str) -> float:
    """Probe duration in seconds via ffprobe (ships with ffmpeg)."""
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", path],
            capture_output=True, text=True, timeout=20,
        )
        data = json.loads(out.stdout or "{}")
        return round(float(data.get("format", {}).get("duration", 0.0)), 1)
    except Exception:
        return 0.0


def _load_model():
    global _model, _model_failed
    if _model is not None or _model_failed:
        return _model
    try:
        from faster_whisper import WhisperModel  # heavy import, lazy
        logbus.log("info", "whisper", f"Loading Whisper model '{config.whisper_model}' (first run downloads weights)…")
        _model = WhisperModel(config.whisper_model, device="cpu", compute_type="int8")
        logbus.log("info", "whisper", "Whisper model ready")
    except Exception as exc:  # noqa: BLE001
        _model_failed = True
        logbus.log("warn", "whisper", f"Whisper unavailable — fallback active ({exc})")
    return _model


def engine_available() -> bool:
    try:
        import faster_whisper  # noqa: F401
        return True
    except Exception:
        return False


def transcribe(path: str) -> Dict:
    duration = audio_duration(path)
    model = _load_model()
    if model is None:
        return {
            "ok": False,
            "text": "",
            "language": "",
            "duration": duration,
            "engine": "unavailable",
            "message": "Transcription engine not available. Paste a transcript, or install faster-whisper for automatic speech-to-text.",
        }
    try:
        segments, info = model.transcribe(path, vad_filter=True)
        text = " ".join(seg.text.strip() for seg in segments).strip()
        logbus.log("info", "whisper", f"Transcribed {duration:.0f}s of audio ({info.language})")
        return {
            "ok": True,
            "text": text,
            "language": info.language,
            "duration": round(info.duration, 1) or duration,
            "engine": f"faster-whisper:{config.whisper_model}",
            "message": "",
        }
    except Exception as exc:  # noqa: BLE001
        logbus.log("error", "whisper", f"Transcription failed: {exc}")
        return {
            "ok": False, "text": "", "language": "", "duration": duration,
            "engine": "error", "message": f"Transcription failed: {exc}",
        }
