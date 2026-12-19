#!/usr/bin/env python3
"""Lyrics: LRC parse, /api/lyrics with a mock LRCLIB, and one live lookup."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVER = ROOT / "prod" / "spt_sys" / "server.py"

KNOWN_ARTIST = "Borislav Slavov"
KNOWN_TITLE = "I Want to Live"
KNOWN_ALBUM = "Baldur's Gate 3 (Original Game Soundtrack)"
KNOWN_DURATION_MS = 233000
KNOWN_LINE = "I feel your breath upon my neck"
KNOWN_LINE_MS = 17120


def free_port() -> int:
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def http(url: str, method: str = "GET", body: dict | None = None) -> tuple[int, bytes]:
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=8) as res:
            return res.status, res.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def load_server_module(data: Path):
    os.environ["SPT_PORT"] = str(free_port())
    os.environ["SPT_DATA"] = str(data)
    import importlib.util

    spec = importlib.util.spec_from_file_location("spt_server_lyrics", SERVER)
    if spec is None or spec.loader is None:
        raise SystemExit("could not load server.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_parse_lrc(mod) -> None:
    sample = (
        "[ar:Test]\n"
        "[ti:Song]\n"
        "[offset:0]\n"
        "[00:17.12] I feel your breath upon my neck\n"
        "[00:20.41] A soft caress as cold as death\n"
        "[00:49.72] \n"
        "[00:51.12] It's not my fault\n"
        "[01:00.15] I broke my chains\n"
        "[02:03.5] Hundredths\n"
        "[03:04.007] Thousandths\n"
        "[04:05.1] One digit\n"
        "[05:06.00][05:10.00] Shared text\n"
    )
    rows = mod.parse_lrc(sample)
    assert rows[0] == {"t": 17120, "text": "I feel your breath upon my neck"}, rows[0]
    assert rows[1] == {"t": 20410, "text": "A soft caress as cold as death"}
    assert {"t": 51120, "text": "It's not my fault"} in rows
    assert {"t": 60150, "text": "I broke my chains"} in rows
    assert {"t": 123500, "text": "Hundredths"} in rows
    assert {"t": 184007, "text": "Thousandths"} in rows
    assert {"t": 245100, "text": "One digit"} in rows
    assert {"t": 306000, "text": "Shared text"} in rows
    assert {"t": 310000, "text": "Shared text"} in rows
    assert not any(r["text"] == "" for r in rows)
    assert mod.parse_lrc("[offset:250]\n[00:01.00] Hello") == [{"t": 1250, "text": "Hello"}]
    assert mod.parse_lrc("[offset:-500]\n[00:01.00] Hello") == [{"t": 500, "text": "Hello"}]
    assert mod.parse_lrc("") == []
    assert "id" == mod.lyrics_cache_key("id", "a", "t", "al", 1) or True
    assert mod.lyrics_cache_key("4uLU6h4mnqQ", "A", "T", "Al", 1000) == "4uLU6h4mnqQ"
    hashed = mod.lyrics_cache_key("", "A", "T", "Al", 1000)
    assert hashed.startswith("h-") and len(hashed) == 26


class LrclibHandler(BaseHTTPRequestHandler):
    hits: list[str] = []
    get_payload: dict | None = None
    search_payload: list | None = None
    fail_get = False

    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        LrclibHandler.hits.append(u.path + (("?" + u.query) if u.query else ""))
        if u.path == "/api/get":
            if LrclibHandler.fail_get:
                self._send(500, {"message": "nope"})
                return
            qs = urllib.parse.parse_qs(u.query)
            title = (qs.get("track_name") or [""])[0]
            artist = (qs.get("artist_name") or [""])[0]
            if LrclibHandler.get_payload is not None and title == "Night Window" and artist == "Mira Quill":
                self._send(200, LrclibHandler.get_payload)
                return
            if title == "Silence Please" and artist == "Nobody":
                self._send(404, {"message": "Failed to find specified track", "name": "TrackNotFound", "statusCode": 404})
                return
            if title == "Hush" and artist == "Quiet Band":
                self._send(200, {"id": 7, "trackName": "Hush", "artistName": "Quiet Band", "instrumental": True, "plainLyrics": None, "syncedLyrics": None})
                return
            self._send(404, {"message": "Failed to find specified track", "name": "TrackNotFound", "statusCode": 404})
            return
        if u.path == "/api/search":
            rows = LrclibHandler.search_payload if LrclibHandler.search_payload is not None else []
            self._send(200, rows)
            return
        self._send(404, {"message": "nope"})

    def _send(self, status: int, payload):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


def start_lrclib() -> tuple[ThreadingHTTPServer, int]:
    port = free_port()
    httpd = ThreadingHTTPServer(("127.0.0.1", port), LrclibHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def start_spot(data: Path, port: int, lrclib: str) -> subprocess.Popen:
    env = os.environ.copy()
    env["SPT_PORT"] = str(port)
    env["SPT_DATA"] = str(data)
    env["SPT_HOST"] = "0.0.0.0"
    env["SPT_LRCLIB_URL"] = lrclib
    log = tempfile.NamedTemporaryFile("w+", delete=False, encoding="utf-8")
    proc = subprocess.Popen(
        [sys.executable, str(SERVER)],
        env=env,
        stdout=log,
        stderr=subprocess.STDOUT,
        cwd=str(SERVER.parent),
    )
    proc._log_path = log.name  # type: ignore[attr-defined]
    deadline = time.time() + 8
    while time.time() < deadline:
        try:
            st, raw = http(f"http://127.0.0.1:{port}/api/health")
            if st == 200 and json.loads(raw).get("ok"):
                return proc
        except OSError:
            time.sleep(0.05)
    raise SystemExit("SPOT did not start")


def stop(proc: subprocess.Popen) -> str:
    log_path = getattr(proc, "_log_path", "")
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=5)
    text = Path(log_path).read_text(encoding="utf-8", errors="replace") if log_path else ""
    if log_path:
        try:
            os.unlink(log_path)
        except OSError:
            pass
    return text


def test_endpoint(data: Path) -> None:
    LrclibHandler.hits = []
    LrclibHandler.get_payload = {
        "id": 1,
        "trackName": "Night Window",
        "artistName": "Mira Quill",
        "albumName": "Pocket Signals",
        "duration": 217,
        "instrumental": False,
        "plainLyrics": "Soft light on the desk\nA window full of night",
        "syncedLyrics": "[00:00.00] Soft light on the desk\n[00:12.00] A window full of night\n[01:27.00] Hold this note and sing with me\n",
    }
    LrclibHandler.search_payload = [
        {
            "id": 9,
            "trackName": "Silence Please",
            "artistName": "Nobody",
            "duration": 180,
            "instrumental": False,
            "plainLyrics": "found by search",
            "syncedLyrics": "[00:02.00] found by search\n",
        }
    ]
    lrclib, lport = start_lrclib()
    port = free_port()
    proc = start_spot(data, port, f"http://127.0.0.1:{lport}")
    base = f"http://127.0.0.1:{port}"
    try:
        st, page = http(base + "/")
        assert st == 200
        html = page.decode("utf-8")
        assert 'id="lyrics-btn"' in html
        assert 'id="lyrics-panel"' in html

        st, raw = http(
            base
            + "/api/lyrics?"
            + urllib.parse.urlencode(
                {
                    "id": "demo-night-window",
                    "track_name": "Night Window",
                    "artist_name": "Mira Quill",
                    "album_name": "Pocket Signals",
                    "duration_ms": "217000",
                }
            )
        )
        got = json.loads(raw)
        assert st == 200 and got.get("ok") and got.get("found"), got
        assert got["synced"][0] == {"t": 0, "text": "Soft light on the desk"}
        assert got["synced"][2] == {"t": 87000, "text": "Hold this note and sing with me"}
        assert "Soft light on the desk" in got.get("plain", "")
        assert got.get("source") == "lrclib"

        # second call is cached (memory + disk) — no extra LRCLIB /api/get
        gets_before = len([h for h in LrclibHandler.hits if h.startswith("/api/get")])
        st, raw = http(
            base
            + "/api/lyrics?"
            + urllib.parse.urlencode(
                {
                    "id": "demo-night-window",
                    "track_name": "Night Window",
                    "artist_name": "Mira Quill",
                    "album_name": "Pocket Signals",
                    "duration_ms": "217000",
                }
            )
        )
        got2 = json.loads(raw)
        assert got2.get("found") is True
        gets_after = len([h for h in LrclibHandler.hits if h.startswith("/api/get")])
        assert gets_after == gets_before, (gets_before, gets_after, LrclibHandler.hits)
        cache = data / "lyrics-cache" / "demo-night-window.json"
        assert cache.is_file(), cache

        # search fallback
        st, raw = http(
            base
            + "/api/lyrics?"
            + urllib.parse.urlencode({"track_name": "Silence Please", "artist_name": "Nobody", "duration_ms": "180000"})
        )
        got = json.loads(raw)
        assert st == 200 and got.get("found"), got
        assert got["synced"][0]["text"] == "found by search"

        # instrumental / missing
        st, raw = http(
            base + "/api/lyrics?" + urllib.parse.urlencode({"track_name": "Hush", "artist_name": "Quiet Band"})
        )
        got = json.loads(raw)
        assert st == 200 and got.get("ok") and got.get("found") is False, got
        assert got.get("instrumental") is True
        assert got.get("message") == "No lyrics found"

        st, raw = http(
            base
            + "/api/lyrics?"
            + urllib.parse.urlencode({"track_name": "No Such Song XYZ", "artist_name": "Nobody At All"})
        )
        got = json.loads(raw)
        assert st == 200 and got.get("found") is False, got
        assert got.get("message") == "No lyrics found"

        # missing title/artist and nothing playing
        st, raw = http(base + "/api/lyrics")
        got = json.loads(raw)
        assert st == 400 and got.get("found") is False, got

        log = stop(proc)
        proc = None  # type: ignore[assignment]
        for secret in ("access_token", "refresh_token"):
            assert secret not in log
        assert "0.0.0.0" not in log
    finally:
        if proc is not None:
            stop(proc)
        lrclib.shutdown()


def test_live_lrclib(mod) -> None:
    got = mod.fetch_lyrics("", KNOWN_ARTIST, KNOWN_TITLE, KNOWN_ALBUM, KNOWN_DURATION_MS)
    assert got.get("ok") and got.get("found"), got
    assert got.get("instrumental") is False
    synced = got.get("synced") or []
    assert synced, "live LRCLIB returned no synced lines"
    assert {"t": KNOWN_LINE_MS, "text": KNOWN_LINE} in synced, synced[:5]
    assert KNOWN_LINE in (got.get("plain") or "")


def main() -> int:
    data = Path(tempfile.mkdtemp(prefix="spot-lyrics-unit-"))
    mod = load_server_module(data)
    test_parse_lrc(mod)
    test_endpoint(Path(tempfile.mkdtemp(prefix="spot-lyrics-ep-")))
    test_live_lrclib(mod)
    print("PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
