import base64
import os
from pathlib import Path

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from .config import config

_key: bytes = b""


def init() -> None:
    """Load or generate the 32-byte AES-256-GCM master key."""
    global _key
    if config.vault_key:
        try:
            raw = base64.b64decode(config.vault_key)
            if len(raw) == 32:
                _key = raw
                return
        except Exception:
            pass
    path: Path = config.data_dir / ".vault-key"
    if path.exists():
        try:
            raw = base64.b64decode(path.read_text().strip())
            if len(raw) == 32:
                _key = raw
                return
        except Exception:
            pass
    _key = os.urandom(32)
    path.write_text(base64.b64encode(_key).decode())
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


def encrypt(plain: str) -> str:
    if not plain:
        return ""
    nonce = os.urandom(12)
    ct = AESGCM(_key).encrypt(nonce, plain.encode(), None)
    return base64.b64encode(nonce + ct).decode()


def decrypt(blob: str) -> str:
    if not blob:
        return ""
    try:
        raw = base64.b64decode(blob)
        nonce, ct = raw[:12], raw[12:]
        return AESGCM(_key).decrypt(nonce, ct, None).decode()
    except Exception:
        return ""


def mask(value: str) -> str:
    if not value:
        return ""
    if len(value) <= 8:
        return "•" * len(value)
    return value[:4] + "•" * 8 + value[-4:]
