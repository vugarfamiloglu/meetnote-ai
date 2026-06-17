import os
from pathlib import Path


def _load_dotenv() -> None:
    env_path = Path(".env")
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


class Config:
    def __init__(self) -> None:
        _load_dotenv()
        self.port = int(os.environ.get("PORT", "8600"))
        self.passcode = os.environ.get("ADMIN_PASSCODE", "note-the-meeting")
        self.secret = os.environ.get("APP_SECRET", "meetnote-dev-secret-change-me")
        self.vault_key = os.environ.get("VAULT_KEY", "")
        self.whisper_model = os.environ.get("WHISPER_MODEL", "base")
        self.data_dir = Path(os.environ.get("DATA_DIR", "data"))
        self.upload_dir = self.data_dir / "uploads"
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.upload_dir.mkdir(parents=True, exist_ok=True)


config = Config()
