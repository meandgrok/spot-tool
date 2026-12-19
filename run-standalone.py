#!/usr/bin/env python3
"""SPOT standalone launcher: start the local server and open it in the browser.

    python run-standalone.py            # http://127.0.0.1:43250/
    python run-standalone.py --no-open  # start the server without opening a browser

The server binds 127.0.0.1 only. Set SPT_PORT to use another port. If you change
the port, the Redirect URI changes too (http://127.0.0.1:<port>/callback), so
update it in your Spotify developer app as well.

SPOT keeps its own Client ID and sign-in tokens in this folder's data/ directory.
"""

from __future__ import annotations

import os
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SERVER = ROOT / "prod" / "spt_sys" / "server.py"
PORT = os.environ.get("SPT_PORT", "43250")
URL = f"http://127.0.0.1:{PORT}/"
HEALTH = f"http://127.0.0.1:{PORT}/api/health"


def healthy() -> bool:
    try:
        with urllib.request.urlopen(HEALTH, timeout=1.0) as resp:
            return resp.status == 200
    except Exception:
        return False


def main() -> int:
    if not SERVER.is_file():
        print(f"server missing: {SERVER}", file=sys.stderr)
        return 1
    open_browser = "--no-open" not in sys.argv[1:]
    if healthy():
        print(f"SPOT is already running at {URL}")
        if open_browser:
            webbrowser.open(URL)
        return 0
    proc = subprocess.Popen([sys.executable, str(SERVER)], cwd=str(SERVER.parent))
    print(f"SPOT on {URL} (loopback only). Press Ctrl+C to stop.")
    if open_browser:
        def opener() -> None:
            for _ in range(100):
                if healthy():
                    webbrowser.open(URL)
                    return
                if proc.poll() is not None:
                    return
                time.sleep(0.2)
        threading.Thread(target=opener, daemon=True).start()
    try:
        return proc.wait()
    except KeyboardInterrupt:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        print("\nbye")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
