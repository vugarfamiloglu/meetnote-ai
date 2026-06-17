import threading
import time
from collections import deque
from typing import Deque, Dict, List

_lock = threading.Lock()
_buf: Deque[Dict] = deque(maxlen=600)
_seq = 0


def log(level: str, scope: str, message: str) -> None:
    global _seq
    with _lock:
        _seq += 1
        _buf.appendleft({
            "id": _seq,
            "ts": int(time.time() * 1000),
            "level": level,
            "scope": scope,
            "message": message,
        })


def recent(after: int = 0) -> List[Dict]:
    with _lock:
        return [ln for ln in _buf if ln["id"] > after][:300]
