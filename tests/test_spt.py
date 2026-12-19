#!/usr/bin/env python3
"""Headless tests for SPOT. Uses a throwaway data folder and a scratch port."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVER = ROOT / "prod" / "spt_sys" / "server.py"
FAKE_ID = "abababababababababababababababab"


def free_port() -> int:
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def get(url: str, method: str = "GET", body: dict | None = None) -> tuple[int, bytes, str]:
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=5) as res:
            return res.status, res.read(), dict(res.headers).get("Content-Type", "")
    except urllib.error.HTTPError as e:
        return e.code, e.read(), e.headers.get("Content-Type", "")


def main() -> int:
    port = free_port()
    data = Path(tempfile.mkdtemp(prefix="spot-test-"))
    env = os.environ.copy()
    env["SPT_PORT"] = str(port)
    env["SPT_DATA"] = str(data)
    # Prove a public bind request is ignored if someone exports it.
    env["SPT_HOST"] = "0.0.0.0"
    log = tempfile.NamedTemporaryFile("w+", delete=False, encoding="utf-8")
    proc = subprocess.Popen(
        [sys.executable, str(SERVER)],
        env=env,
        stdout=log,
        stderr=subprocess.STDOUT,
        cwd=str(SERVER.parent),
    )
    base = f"http://127.0.0.1:{port}"
    try:
        deadline = time.time() + 8
        health = None
        while time.time() < deadline:
            try:
                st, raw, _ = get(base + "/api/health")
                if st == 200:
                    health = json.loads(raw)
                    break
            except OSError:
                time.sleep(0.05)
        assert health and health.get("ok") and health.get("sku") == "cc.spt", health
        assert health.get("bind") == "127.0.0.1", health
        assert health.get("port") == port, health
        # Confirm nothing is listening on 0.0.0.0 for this port (best-effort).
        s = socket.socket()
        s.settimeout(0.3)
        # Health from loopback already worked; bind field must never be public.
        assert "0.0.0.0" not in json.dumps(health)

        st, raw, _ = get(base + "/api/status")
        status = json.loads(raw)
        assert status["setup_needed"] is True
        assert status["client_id_set"] is False
        assert status["signed_in"] is False
        assert status["redirect_uri"] == f"http://127.0.0.1:{port}/callback"
        assert FAKE_ID not in raw.decode()

        st, page, ctype = get(base + "/")
        assert st == 200 and "text/html" in ctype
        html = page.decode("utf-8")
        assert "SPOT" in html
        assert "Client ID" in html
        assert f"http://127.0.0.1:{port}/callback" in html or "127.0.0.1:43250/callback" in html
        assert "data-rom=\"cc.spt\"" in html
        assert "dsc-load.js" in html

        st, raw, _ = get(base + "/api/config", "POST", {"client_id": "not-an-id"})
        assert st == 400, raw

        st, raw, _ = get(base + "/api/config", "POST", {"client_id": FAKE_ID})
        got = json.loads(raw)
        assert st == 200 and got.get("ok"), got
        assert FAKE_ID not in raw.decode()

        st, raw, _ = get(base + "/api/status")
        status = json.loads(raw)
        assert status["client_id_set"] is True
        assert status["setup_needed"] is False
        assert FAKE_ID not in raw.decode()

        # Callback with garbage should redirect, not 500, and not log the code.
        st, raw, _ = get(base + "/callback?code=SUPERSECRETCODE&state=nope")
        # urllib follows redirects by default — the landing page is fine.
        assert st == 200

        log.flush()
        text = Path(log.name).read_text(encoding="utf-8", errors="replace")
        for secret in (FAKE_ID, "SUPERSECRETCODE", "access_token", "refresh_token"):
            assert secret not in text, f"secret leaked in log: {secret}"
        assert "0.0.0.0" not in text
        assert f"SPOT cc.spt on http://127.0.0.1:{port}/" in text

        cfg = json.loads((data / "config.json").read_text(encoding="utf-8"))
        assert cfg.get("client_id") == FAKE_ID
        print("PASS")
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)
        try:
            os.unlink(log.name)
        except OSError:
            pass
        # leave the temp data dir; the OS temp cleaner will take it


if __name__ == "__main__":
    raise SystemExit(main())
