#!/usr/bin/env python3
"""Sign-in flow: open-in-browser, CSRF, callback page, status polling, mock token endpoint."""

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
FAKE_ID = "abababababababababababababababab"
FAKE_ACCESS = "TESTACCESS_TOKEN_VALUE_NOTREAL"
FAKE_REFRESH = "TESTREFRESH_TOKEN_VALUE_NOTREAL"


def free_port() -> int:
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def http(url: str, method: str = "GET", body: dict | None = None, origin: str | None = None,
         follow: bool = True) -> tuple[int, bytes, dict[str, str]]:
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    if origin:
        req.add_header("Origin", origin)
    opener = urllib.request.build_opener() if follow else urllib.request.build_opener(
        type("N", (urllib.request.HTTPRedirectHandler,), {"redirect_request": lambda *a, **k: None})()
    )
    try:
        with opener.open(req, timeout=5) as res:
            return res.status, res.read(), {k.lower(): v for k, v in res.headers.items()}
    except urllib.error.HTTPError as e:
        return e.code, e.read(), {k.lower(): v for k, v in e.headers.items()}


class TokenHandler(BaseHTTPRequestHandler):
    seen_code = ""
    seen_verifier = ""

    def log_message(self, fmt, *args):
        pass

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n).decode("utf-8") if n else ""
        form = urllib.parse.parse_qs(raw, keep_blank_values=False)
        TokenHandler.seen_code = (form.get("code") or [""])[0]
        TokenHandler.seen_verifier = (form.get("code_verifier") or [""])[0]
        grant = (form.get("grant_type") or [""])[0]
        body = {
            "access_token": FAKE_ACCESS,
            "refresh_token": FAKE_REFRESH,
            "token_type": "Bearer",
            "expires_in": 3600,
            "scope": "user-read-playback-state",
        }
        raw_out = json.dumps(body).encode("utf-8") if grant in ("authorization_code", "refresh_token") else b"{}"
        self.send_response(200 if grant else 400)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw_out)))
        self.end_headers()
        self.wfile.write(raw_out)


def start_token_server() -> tuple[ThreadingHTTPServer, int]:
    port = free_port()
    httpd = ThreadingHTTPServer(("127.0.0.1", port), TokenHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def start_spot(data: Path, port: int, token_url: str, record: Path) -> subprocess.Popen:
    env = os.environ.copy()
    env["SPT_PORT"] = str(port)
    env["SPT_DATA"] = str(data)
    env["SPT_HOST"] = "0.0.0.0"
    env["SPT_TOKEN_URL"] = token_url
    env["SPT_OPEN_RECORD"] = str(record)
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
            st, raw, _ = http(f"http://127.0.0.1:{port}/api/health")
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


def main() -> int:
    token_httpd, token_port = start_token_server()
    data = Path(tempfile.mkdtemp(prefix="spot-login-"))
    record = data / "opened.url"
    port = free_port()
    proc = start_spot(data, port, f"http://127.0.0.1:{token_port}/token", record)
    base = f"http://127.0.0.1:{port}"
    origin = base
    try:
        st, raw, _ = http(base + "/api/config", "POST", {"client_id": FAKE_ID}, origin=origin)
        assert st == 200 and json.loads(raw).get("ok"), raw

        st, raw, _ = http(base + "/api/status", origin=origin)
        status = json.loads(raw)
        assert status["client_id_set"] is True and status["signed_in"] is False
        csrf = status["csrf"]
        assert csrf and FAKE_ID not in raw.decode()

        # No CSRF token -> refused
        st, raw, _ = http(base + "/api/login/open", "POST", {}, origin=origin)
        assert st == 403, raw
        assert not record.is_file()

        # Bad origin -> refused
        st, raw, _ = http(base + "/api/login/open", "POST", {"csrf": csrf}, origin="https://example.com")
        assert st == 403, raw
        assert not record.is_file()

        # Status csrf is still valid (failed attempts must not consume it)
        st, raw, _ = http(base + "/api/login/open", "POST", {"csrf": csrf}, origin=origin)
        got = json.loads(raw)
        assert st == 200 and got.get("ok") and got.get("opened") is True, got
        assert "url" not in got  # startfile/record path succeeded; do not echo the authorize URL
        assert record.is_file()
        url = record.read_text(encoding="utf-8")
        parsed = urllib.parse.urlparse(url)
        qs = urllib.parse.parse_qs(parsed.query)
        assert parsed.scheme == "https" and parsed.netloc == "accounts.spotify.com"
        assert parsed.path == "/authorize"
        assert qs.get("response_type") == ["code"]
        assert qs.get("code_challenge_method") == ["S256"]
        assert qs.get("client_id") == [FAKE_ID]
        assert qs.get("redirect_uri") == [f"{base}/callback"]
        state = (qs.get("state") or [""])[0]
        challenge = (qs.get("code_challenge") or [""])[0]
        assert state and challenge
        # PKCE lives on the server: a second open with a new csrf replaces it,
        # but this first state must still finish if we callback before retrying.

        # Replay of the same csrf must fail (one-time)
        st, raw, _ = http(base + "/api/login/open", "POST", {"csrf": csrf}, origin=origin)
        assert st == 403, raw

        # Callback in the "browser tab": exchange against the mock token endpoint
        cb = f"{base}/callback?code=BROWSERCODE&state={urllib.parse.quote(state)}"
        st, raw, headers = http(cb, follow=False)
        assert st in (302, 301, 303), st
        loc = headers.get("location") or ""
        assert loc.startswith("/signed.html") and "error" not in loc, loc

        st, page, _ = http(base + loc, follow=True)
        html = page.decode("utf-8")
        assert st == 200
        assert "Signed in" in html
        assert "close this tab" in html.lower()
        assert "data-rom=\"cc.spt\"" in html
        assert FAKE_ACCESS not in html and FAKE_REFRESH not in html and "BROWSERCODE" not in html

        st, raw, _ = http(base + "/api/status")
        status = json.loads(raw)
        assert status["signed_in"] is True
        assert status["setup_needed"] is False
        assert FAKE_ID not in raw.decode()
        assert FAKE_ACCESS not in raw.decode() and FAKE_REFRESH not in raw.decode()

        # Mock token endpoint received the server-side verifier, not an empty one
        assert TokenHandler.seen_code == "BROWSERCODE"
        assert TokenHandler.seen_verifier  # PKCE verifier was stored server-side

        # Tokens file exists on disk; we check keys only, never print values
        tok_path = data / "tokens.json"
        assert tok_path.is_file()
        saved = json.loads(tok_path.read_text(encoding="utf-8"))
        assert saved.get("access_token") == FAKE_ACCESS
        assert saved.get("refresh_token") == FAKE_REFRESH

        # Error callback page
        st, raw, headers = http(f"{base}/callback?error=access_denied&state=nope", follow=False)
        assert st in (302, 301, 303)
        loc = headers.get("location") or ""
        assert "error=1" in loc
        st, page, _ = http(base + loc)
        assert "Sign-in did not finish" in page.decode("utf-8")

        log = stop(proc)
        proc = None  # type: ignore[assignment]
        for secret in (FAKE_ID, FAKE_ACCESS, FAKE_REFRESH, "BROWSERCODE", state, challenge, TokenHandler.seen_verifier):
            assert secret not in log, "secret leaked in log"
        assert "0.0.0.0" not in log
        print("PASS")
        return 0
    finally:
        if proc is not None:
            stop(proc)
        token_httpd.shutdown()


if __name__ == "__main__":
    raise SystemExit(main())
