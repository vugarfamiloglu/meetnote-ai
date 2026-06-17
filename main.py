import uvicorn

from app import db, logbus, seed, vault
from app.config import config
from app.server import app


def main() -> None:
    vault.init()
    db.init()
    seed.run()
    logbus.log("info", "server", f"MeetNote AI studio online on :{config.port}")
    print(f"\n  MeetNote AI  ->  http://localhost:{config.port}\n  passcode: {config.passcode}\n")
    uvicorn.run(app, host="0.0.0.0", port=config.port, log_level="warning")


if __name__ == "__main__":
    main()
