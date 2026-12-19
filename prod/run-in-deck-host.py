#!/usr/bin/env python3
"""SPOT -> The Deck Host (companion window)."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

PROD = Path(__file__).resolve().parent
SYS = PROD / "spt_sys"
# prod -> SPOT -> Maker_CC -> the Pocket ROM collection root
DECK = PROD.parents[2] / "Maker_CC" / "ROM_DECK" / "shell" / "deck_host.py"
PORT = os.environ.get("SPT_PORT", "43250")
URL = f"http://127.0.0.1:{PORT}/"
HEALTH = f"http://127.0.0.1:{PORT}/api/health"


def main() -> int:
    if not (SYS / "server.py").is_file():
        print("server missing", file=sys.stderr)
        return 1
    if not DECK.is_file():
        print(f"Deck Host missing: {DECK}", file=sys.stderr)
        return 1
    cmd = [
        sys.executable,
        str(DECK),
        "--title",
        "SPOT",
        "--profile",
        "companion",
        "--width",
        os.environ.get("SPT_WIDTH", "360"),
        "--height",
        os.environ.get("SPT_HEIGHT", "540"),
        "--min-width",
        "300",
        "--min-height",
        "420",
        "--url",
        URL,
        "--health",
        HEALTH,
        "--health-timeout",
        "20",
        "--spawn",
        f"{sys.executable} server.py",
        "--spawn-cwd",
        str(SYS),
    ]
    print("SPOT · cc.spt · Deck Host")
    print(f"  url: {URL}")
    return subprocess.call(cmd)


if __name__ == "__main__":
    raise SystemExit(main())
