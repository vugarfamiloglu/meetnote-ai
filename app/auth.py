import hashlib
import hmac
import time

from .config import config

COOKIE = "mn_session"
TTL = 12 * 60 * 60  # 12 hours


def _mac(value: str) -> str:
    return hmac.new(config.secret.encode(), value.encode(), hashlib.sha256).hexdigest()


def verify_passcode(passcode: str) -> bool:
    if not passcode:
        return False
    return hmac.compare_digest(_mac("pass:" + passcode), _mac("pass:" + config.passcode))


def make_token() -> str:
    value = f"auth:{int(time.time()) + TTL}"
    return f"{value}.{_mac(value)}"


def verify_token(token: str) -> bool:
    if not token or "." not in token:
        return False
    value, sig = token.rsplit(".", 1)
    if not hmac.compare_digest(sig, _mac(value)):
        return False
    try:
        exp = int(value.split(":", 1)[1])
    except (ValueError, IndexError):
        return False
    return exp > int(time.time())
