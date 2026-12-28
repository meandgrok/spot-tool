#!/usr/bin/env python3
"""SPOT · cc.spt — pocket Spotify remote. Binds 127.0.0.1 only; never the LAN."""

from __future__ import annotations

import base64
import hashlib
import json
import mimetypes
import os
import random
import re
import secrets
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

SKU = "cc.spt"
HOST = "127.0.0.1"
PORT = int(os.environ.get("SPT_PORT", "43250"))
SYS = Path(__file__).resolve().parent
ROOT = SYS.parents[1]  # .../SPOT
DATA = Path(os.environ.get("SPT_DATA") or (ROOT / "data"))
CONFIG_PATH = DATA / "config.json"
TOKENS_PATH = DATA / "tokens.json"
LYRICS_CACHE = DATA / "lyrics-cache"
LRCLIB_BASE = os.environ.get("SPT_LRCLIB_URL", "https://lrclib.net").rstrip("/")
LRCLIB_UA = "SPOT (cc.spt)"

AUTH_URL = os.environ.get("SPT_AUTH_URL", "https://accounts.spotify.com/authorize")
TOKEN_URL = os.environ.get("SPT_TOKEN_URL", "https://accounts.spotify.com/api/token")
API = "https://api.spotify.com/v1"
SCOPES = " ".join(
    (
        "user-read-playback-state",
        "user-modify-playback-state",
        "user-read-currently-playing",
        # Posh SPOT library drawer: playlists, Liked Songs, and search results.
        "playlist-read-private",
        "playlist-read-collaborative",
        "user-library-read",
        # callSPOT posh pass: create a new playlist from the frontend (+ New Playlist).
        "playlist-modify-private",
        "playlist-modify-public",
    )
)
LIBRARY_SCOPES = ("playlist-read-private", "playlist-read-collaborative", "user-library-read")
CLIENT_ID_RE = __import__("re").compile(r"^[0-9a-fA-F]{32}$")

_lock = threading.Lock()
_auth: dict[str, Any] = {}  # PKCE state + verifier live only on the server
_csrf: dict[str, str] = {}
_lyrics_mem: dict[str, dict[str, Any]] = {}


def redirect_uri() -> str:
    return f"http://{HOST}:{PORT}/callback"


def _atomic_write(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = (json.dumps(data, indent=2) + "\n").encode("utf-8")
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(raw)
        Path(tmp).replace(path)
    except Exception:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def _read_json(path: Path) -> dict[str, Any]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def load_config() -> dict[str, Any]:
    return _read_json(CONFIG_PATH)


def load_tokens() -> dict[str, Any]:
    return _read_json(TOKENS_PATH)


def client_id() -> str:
    return str(load_config().get("client_id") or "").strip()


def valid_client_id(raw: Any) -> str:
    s = str(raw or "").strip()
    if CLIENT_ID_RE.fullmatch(s):
        return s
    return ""


def save_client_id(cid: str) -> None:
    _atomic_write(CONFIG_PATH, {"client_id": cid})


def clear_tokens() -> None:
    try:
        if TOKENS_PATH.is_file():
            TOKENS_PATH.unlink()
    except OSError:
        pass


def _b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def new_pkce() -> tuple[str, str, str]:
    verifier = _b64url(secrets.token_bytes(32))
    challenge = _b64url(hashlib.sha256(verifier.encode("ascii")).digest())
    state = _b64url(secrets.token_bytes(24))
    return verifier, challenge, state


def csrf_token() -> str:
    with _lock:
        tok = str(_csrf.get("token") or "")
        if not tok:
            tok = secrets.token_urlsafe(32)
            _csrf["token"] = tok
        return tok


def csrf_take(got: str) -> bool:
    got = str(got or "")
    with _lock:
        want = str(_csrf.get("token") or "")
        if not want or not got or len(want) != len(got) or not secrets.compare_digest(got, want):
            return False
        _csrf["token"] = secrets.token_urlsafe(32)
        return True


def origin_ok(handler: BaseHTTPRequestHandler) -> bool:
    raw = (handler.headers.get("Origin") or "").strip()
    if not raw:
        raw = (handler.headers.get("Referer") or "").strip()
        if not raw:
            return True
    try:
        u = urllib.parse.urlparse(raw)
    except ValueError:
        return False
    if u.scheme not in ("http", "https"):
        return False
    host = (u.hostname or "").lower()
    if host in ("127.0.0.1", "localhost", "::1"):
        return True
    # Surface may be opened at this PC's LAN address; the TCP client is still loopback.
    parts = host.split(".")
    if len(parts) == 4 and all(x.isdigit() for x in parts):
        a, b = int(parts[0]), int(parts[1])
        if a == 10 or a == 192 and b == 168 or a == 172 and 16 <= b <= 31:
            return True
    return False


def open_in_browser(url: str) -> bool:
    """Open the authorize URL in the real default browser. Never log the URL (it carries the client id)."""
    rec = (os.environ.get("SPT_OPEN_RECORD") or "").strip()
    if rec:
        Path(rec).write_text(url, encoding="utf-8")
        return True
    try:
        if sys.platform == "win32":
            os.startfile(url)  # default browser, top-level, outside the Surface iframe
            return True
        import webbrowser
        return bool(webbrowser.open(url, new=1, autoraise=True))
    except OSError:
        return False


def _form(url: str, body: dict[str, str], headers: dict[str, str] | None = None) -> dict[str, Any]:
    data = urllib.parse.urlencode(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    req.add_header("Accept", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            raw = res.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        # Do not include the request body or token fields in any message.
        return {"ok": False, "error": _spotify_http_error(e)}
    except (OSError, urllib.error.URLError):
        return {"ok": False, "error": "could not reach Spotify"}
    try:
        parsed = json.loads(raw) if raw else {}
    except ValueError:
        return {"ok": False, "error": "unexpected reply from Spotify"}
    if not isinstance(parsed, dict):
        return {"ok": False, "error": "unexpected reply from Spotify"}
    return {"ok": True, **parsed}


def _spotify_http_error(e: urllib.error.HTTPError) -> str:
    try:
        body = e.read().decode("utf-8", "replace")
        parsed = json.loads(body)
        err = parsed.get("error")
        if isinstance(err, dict):
            msg = str(err.get("message") or "").strip()
            if msg:
                return msg
        if isinstance(err, str) and err:
            desc = str(parsed.get("error_description") or "").strip()
            # Descriptions can echo parameters; keep them short and generic
            # if they look like they might contain secrets.
            if desc and "token" not in desc.lower() and "code" not in desc.lower():
                return desc
            return err
    except Exception:
        pass
    if e.code == 401:
        return "not signed in, or the session expired"
    if e.code == 403:
        return "Spotify refused that (Premium is required for playback control)"
    if e.code == 404:
        return "no active Spotify device — open Spotify on a phone or this PC"
    if e.code == 429:
        return "Spotify asked us to slow down; try again in a moment"
    return f"Spotify returned {e.code}"


def store_tokens(parsed: dict[str, Any], previous: dict[str, Any] | None = None) -> None:
    access = str(parsed.get("access_token") or "")
    if not access:
        raise ValueError("missing access token")
    refresh = str(parsed.get("refresh_token") or "") or str((previous or {}).get("refresh_token") or "")
    expires_in = parsed.get("expires_in")
    try:
        life = int(expires_in)
    except (TypeError, ValueError):
        life = 3600
    doc = {
        "access_token": access,
        "refresh_token": refresh,
        "token_type": str(parsed.get("token_type") or "Bearer"),
        "scope": str(parsed.get("scope") or SCOPES),
        "expires_at": int(time.time()) + max(30, life),
    }
    _atomic_write(TOKENS_PATH, doc)


def exchange_code(code: str, verifier: str) -> dict[str, Any]:
    cid = client_id()
    if not cid:
        return {"ok": False, "error": "no client id yet"}
    got = _form(
        TOKEN_URL,
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": redirect_uri(),
            "client_id": cid,
            "code_verifier": verifier,
        },
    )
    if not got.get("ok") or not got.get("access_token"):
        return {"ok": False, "error": str(got.get("error") or "could not finish sign-in")}
    store_tokens(got)
    return {"ok": True}


def refresh_tokens(row: dict[str, Any]) -> dict[str, Any]:
    cid = client_id()
    refresh = str(row.get("refresh_token") or "")
    if not cid or not refresh:
        return {}
    got = _form(
        TOKEN_URL,
        {
            "grant_type": "refresh_token",
            "refresh_token": refresh,
            "client_id": cid,
        },
    )
    if not got.get("ok") or not got.get("access_token"):
        return {}
    store_tokens(got, row)
    return load_tokens()


def access_token() -> str:
    with _lock:
        row = load_tokens()
        if not row.get("access_token"):
            return ""
        try:
            exp = int(row.get("expires_at") or 0)
        except (TypeError, ValueError):
            exp = 0
        if exp and exp < time.time() + 45:
            row = refresh_tokens(row) or {}
        return str(row.get("access_token") or "")


def api(method: str, path: str, body: dict[str, Any] | None = None, query: dict[str, str] | None = None) -> dict[str, Any]:
    token = access_token()
    if not token:
        return {"ok": False, "error": "not signed in", "signed_in": False, "status": 401}

    def once(tok: str) -> dict[str, Any]:
        q = f"?{urllib.parse.urlencode(query)}" if query else ""
        url = API + path + q
        data = None if body is None else json.dumps(body).encode("utf-8")
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header("Authorization", "Bearer " + tok)
        req.add_header("Accept", "application/json")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                raw = res.read().decode("utf-8")
                status = res.status
        except urllib.error.HTTPError as e:
            return {"ok": False, "error": _spotify_http_error(e), "status": e.code}
        except (OSError, urllib.error.URLError):
            return {"ok": False, "error": "could not reach Spotify"}
        if not raw:
            return {"ok": True, "status": status, "empty": True}
        try:
            parsed = json.loads(raw)
        except ValueError:
            return {"ok": False, "error": "unexpected reply from Spotify"}
        if isinstance(parsed, dict):
            return {"ok": True, "status": status, **parsed}
        return {"ok": True, "status": status, "data": parsed}

    got = once(token)
    if got.get("status") == 401:
        with _lock:
            row = refresh_tokens(load_tokens())
            tok = str((row or {}).get("access_token") or "")
        if tok:
            got = once(tok)
        if got.get("status") == 401:
            clear_tokens()
            got = {"ok": False, "error": "session expired — sign in again", "signed_in": False, "status": 401}
    return got


def art_url(item: dict[str, Any]) -> str:
    images = ((item.get("album") or {}).get("images")) or item.get("images") or []
    if not isinstance(images, list):
        return ""
    # Prefer a mid-size image (around 300px) for the widget.
    ranked = []
    for im in images:
        if not isinstance(im, dict):
            continue
        url = str(im.get("url") or "")
        if not url.startswith("https://"):
            continue
        try:
            w = int(im.get("width") or 0)
        except (TypeError, ValueError):
            w = 0
        ranked.append((abs(w - 300) if w else 999, -w, url))
    ranked.sort()
    return ranked[0][2] if ranked else ""


def _disallows(actions: Any) -> dict[str, bool]:
    """Spotify playback `actions.disallows`: which remote controls this device refuses right now."""
    out: dict[str, bool] = {}
    if isinstance(actions, dict) and isinstance(actions.get("disallows"), dict):
        for k, v in actions["disallows"].items():
            if v:
                out[str(k)] = True
    return out


def public_player(raw: dict[str, Any]) -> dict[str, Any]:
    if not raw.get("ok"):
        return raw
    if raw.get("empty") or (raw.get("status") == 204):
        return {"ok": True, "active": False, "is_playing": False, "item": None, "device": None}
    item = raw.get("item") if isinstance(raw.get("item"), dict) else None
    dev = raw.get("device") if isinstance(raw.get("device"), dict) else None
    artists = []
    title = ""
    duration = 0
    if item:
        title = str(item.get("name") or "")
        try:
            duration = int(item.get("duration_ms") or 0)
        except (TypeError, ValueError):
            duration = 0
        for a in item.get("artists") or []:
            if isinstance(a, dict) and a.get("name"):
                artists.append(str(a["name"]))
    device = None
    volume = None
    if dev:
        try:
            volume = int(dev["volume_percent"]) if dev.get("volume_percent") is not None else None
        except (TypeError, ValueError):
            volume = None
        device = {
            "id": str(dev.get("id") or ""),
            "name": str(dev.get("name") or "unknown device"),
            "type": str(dev.get("type") or ""),
            "volume_percent": volume,
            "is_active": bool(dev.get("is_active")),
            "is_restricted": bool(dev.get("is_restricted")),
            "supports_volume": dev.get("supports_volume") is not False,
        }
    try:
        progress = int(raw.get("progress_ms") or 0)
    except (TypeError, ValueError):
        progress = 0
    return {
        "ok": True,
        "active": bool(item or dev),
        "is_playing": bool(raw.get("is_playing")),
        "progress_ms": progress,
        "item": None
        if not item
        else {
            "id": str(item.get("id") or ""),
            "title": title,
            "artists": artists,
            "artist": ", ".join(artists),
            "album": str((item.get("album") or {}).get("name") or ""),
            "duration_ms": duration,
            "art": art_url(item),
        },
        "device": device,
        "shuffle": bool(raw.get("shuffle_state")),
        "repeat": str(raw.get("repeat_state") or "off"),
        "disallows": _disallows(raw.get("actions")),
    }


def public_devices(raw: dict[str, Any]) -> dict[str, Any]:
    if not raw.get("ok"):
        return raw
    out = []
    for d in raw.get("devices") or []:
        if not isinstance(d, dict):
            continue
        try:
            vol = int(d["volume_percent"]) if d.get("volume_percent") is not None else None
        except (TypeError, ValueError):
            vol = None
        out.append(
            {
                "id": str(d.get("id") or ""),
                "name": str(d.get("name") or "unknown device"),
                "type": str(d.get("type") or ""),
                "volume_percent": vol,
                "is_active": bool(d.get("is_active")),
                "is_restricted": bool(d.get("is_restricted")),
            }
        )
    return {"ok": True, "devices": out}


def start_login() -> str | None:
    cid = client_id()
    if not cid:
        return None
    verifier, challenge, state = new_pkce()
    with _lock:
        _auth.clear()
        _auth.update({"state": state, "verifier": verifier, "created": time.time()})
    q = urllib.parse.urlencode(
        {
            "client_id": cid,
            "response_type": "code",
            "redirect_uri": redirect_uri(),
            "code_challenge_method": "S256",
            "code_challenge": challenge,
            "state": state,
            "scope": SCOPES,
        }
    )
    return f"{AUTH_URL}?{q}"


def finish_login(params: dict[str, list[str]]) -> dict[str, Any]:
    def first(key: str) -> str:
        rows = params.get(key) or []
        return str(rows[0]) if rows else ""

    err = first("error")
    if err:
        return {"ok": False, "error": "sign-in was cancelled" if err == "access_denied" else "sign-in did not finish"}
    code = first("code")
    state = first("state")
    with _lock:
        want = str(_auth.get("state") or "")
        verifier = str(_auth.get("verifier") or "")
        created = float(_auth.get("created") or 0)
        _auth.clear()
    if not code or not state or not want or state != want:
        return {"ok": False, "error": "sign-in could not be checked; try again"}
    if created and time.time() - created > 600:
        return {"ok": False, "error": "sign-in timed out; try again"}
    return exchange_code(code, verifier)


def status_payload() -> dict[str, Any]:
    cid = bool(client_id())
    signed = bool(load_tokens().get("access_token") or load_tokens().get("refresh_token"))
    return {
        "ok": True,
        "sku": SKU,
        "port": PORT,
        "bind": HOST,
        "redirect_uri": redirect_uri(),
        "client_id_set": cid,
        "signed_in": signed,
        "setup_needed": not cid,
        "csrf": csrf_token(),
        **library_scope_state(),
    }



_LRC_TAG = re.compile(r"\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]")
_LRC_OFFSET = re.compile(r"^\[offset:([+-]?\d+)\]\s*$", re.I)
_LRC_META = re.compile(r"^\[(ar|ti|al|au|by|re|ve|length):", re.I)
_CACHE_ID = re.compile(r"^[A-Za-z0-9_-]{1,80}$")


# ---------------------------------------------------------------- library drawer
# Playlists / Liked Songs / Search / Queue. Read paths plus play-a-track and
# add-to-queue, all through the same token + refresh logic as the player.

_SPOTIFY_ID = re.compile(r"^[A-Za-z0-9]{10,40}$")
_SPOTIFY_URI = re.compile(r"^spotify:(track|episode):[A-Za-z0-9]{10,40}$")
_CONTEXT_URI = re.compile(r"^spotify:(playlist|album|artist|show):[A-Za-z0-9]{10,40}$")


def granted_scopes() -> set[str]:
    return set(str(load_tokens().get("scope") or "").split())


def library_scope_state() -> dict[str, Any]:
    have = granted_scopes()
    signed = bool(load_tokens().get("access_token") or load_tokens().get("refresh_token"))
    missing = [s for s in LIBRARY_SCOPES if s not in have] if signed and have else []
    return {"library_scopes_ok": not missing, "missing_scopes": missing}


def _int(v: Any) -> int:
    try:
        return int(v or 0)
    except (TypeError, ValueError):
        return 0


def public_track(item: Any) -> dict[str, Any] | None:
    if not isinstance(item, dict):
        return None
    if item.get("is_local"):
        return None
    artists = [str(a.get("name")) for a in (item.get("artists") or []) if isinstance(a, dict) and a.get("name")]
    album = item.get("album") if isinstance(item.get("album"), dict) else {}
    art = art_url(item) if album else ""
    if not art and isinstance(item.get("images"), list):
        art = art_url({"images": item.get("images")})
    show = item.get("show") if isinstance(item.get("show"), dict) else None
    if show and not artists and show.get("publisher"):
        artists = [str(show.get("publisher"))]
    return {
        "id": str(item.get("id") or ""),
        "uri": str(item.get("uri") or ""),
        "title": str(item.get("name") or ""),
        "artists": artists,
        "artist": ", ".join(artists),
        "album": str(album.get("name") or (show or {}).get("name") or ""),
        "duration_ms": _int(item.get("duration_ms")),
        "art": art,
    }


def _needs_signin() -> dict[str, Any] | None:
    if not client_id():
        return {"ok": False, "setup_needed": True, "signed_in": False, "error": "set up SPOT first"}
    if not load_tokens().get("access_token") and not load_tokens().get("refresh_token"):
        return {"ok": False, "signed_in": False, "error": "not signed in"}
    return None


def _scope_error(got: dict[str, Any]) -> dict[str, Any]:
    if got.get("status") == 403 and not got.get("ok"):
        st = library_scope_state()
        if st["missing_scopes"]:
            return {
                **got,
                "needs_reauth": True,
                "error": "Sign in again to let SPOT read your playlists and Liked Songs.",
            }
    return got


def library_playlists() -> dict[str, Any]:
    miss = _needs_signin()
    if miss:
        return miss
    got = api("GET", "/me/playlists", None, {"limit": "50"})
    if not got.get("ok"):
        return _scope_error(got)
    out = []
    for p in got.get("items") or []:
        if not isinstance(p, dict) or not p.get("id"):
            continue
        tracks = p.get("tracks") if isinstance(p.get("tracks"), dict) else {}
        owner = p.get("owner") if isinstance(p.get("owner"), dict) else {}
        out.append(
            {
                "id": str(p.get("id")),
                "uri": str(p.get("uri") or ""),
                "name": str(p.get("name") or "Untitled playlist"),
                "owner": str(owner.get("display_name") or ""),
                "total": _int(tracks.get("total")),
                "art": art_url({"images": p.get("images") or []}),
            }
        )
    liked = api("GET", "/me/tracks", None, {"limit": "1"})
    liked_total = _int(liked.get("total")) if liked.get("ok") else None
    return {"ok": True, "playlists": out, "liked_total": liked_total}


def _rows_from_items(items: Any) -> list[dict[str, Any]]:
    rows = []
    for row in items or []:
        if not isinstance(row, dict):
            continue
        tr = row.get("track") if isinstance(row.get("track"), dict) else row.get("item")
        pub = public_track(tr)
        if pub:
            rows.append(pub)
    return rows



def library_create_playlist(name: str) -> dict[str, Any]:
    """Create a new (private) playlist on the signed-in Spotify account."""
    miss = _needs_signin()
    if miss:
        return miss
    name = " ".join(str(name or "").split())[:100]
    if not name:
        return {"ok": False, "error": "Give the playlist a name."}
    have = granted_scopes()
    if have and not ({"playlist-modify-private", "playlist-modify-public"} & have):
        return {
            "ok": False,
            "needs_reauth": True,
            "error": "Sign in again to let callSPOT create playlists.",
        }
    got = api("POST", "/me/playlists", {"name": name, "public": False})
    if not got.get("ok"):
        if got.get("status") == 403:
            return {**got, "needs_reauth": True, "error": "Sign in again to let callSPOT create playlists."}
        return got
    images = got.get("images") or []
    art = ""
    if images and isinstance(images[0], dict):
        art = images[0].get("url") or ""
    return {
        "ok": True,
        "playlist": {
            "id": got.get("id"),
            "name": got.get("name") or name,
            "uri": got.get("uri"),
            "total": 0,
            "art": art,
        },
    }

def library_playlist_tracks(pid: str) -> dict[str, Any]:
    miss = _needs_signin()
    if miss:
        return miss
    if not _SPOTIFY_ID.match(pid or ""):
        return {"ok": False, "error": "unknown playlist"}
    got = api(
        "GET",
        f"/playlists/{pid}/tracks",
        None,
        {"limit": "100", "additional_types": "track,episode"},
    )
    if not got.get("ok"):
        return _scope_error(got)
    return {"ok": True, "tracks": _rows_from_items(got.get("items")), "total": _int(got.get("total"))}


def library_liked() -> dict[str, Any]:
    miss = _needs_signin()
    if miss:
        return miss
    got = api("GET", "/me/tracks", None, {"limit": "50"})
    if not got.get("ok"):
        return _scope_error(got)
    return {"ok": True, "tracks": _rows_from_items(got.get("items")), "total": _int(got.get("total"))}


def library_search(q: str) -> dict[str, Any]:
    miss = _needs_signin()
    if miss:
        return miss
    q = (q or "").strip()[:120]
    if not q:
        return {"ok": True, "tracks": [], "playlists": []}
    got = api("GET", "/search", None, {"q": q, "type": "track,playlist", "limit": "12"})
    if not got.get("ok"):
        return _scope_error(got)
    tracks = []
    for t in ((got.get("tracks") or {}).get("items") or []):
        pub = public_track(t)
        if pub:
            tracks.append(pub)
    playlists = []
    for p in ((got.get("playlists") or {}).get("items") or []):
        if not isinstance(p, dict) or not p.get("id"):
            continue
        owner = p.get("owner") if isinstance(p.get("owner"), dict) else {}
        playlists.append(
            {
                "id": str(p.get("id")),
                "uri": str(p.get("uri") or ""),
                "name": str(p.get("name") or ""),
                "owner": str(owner.get("display_name") or ""),
                "art": art_url({"images": p.get("images") or []}),
            }
        )
    return {"ok": True, "tracks": tracks, "playlists": playlists}


def library_queue() -> dict[str, Any]:
    miss = _needs_signin()
    if miss:
        return miss
    got = api("GET", "/me/player/queue")
    if not got.get("ok"):
        return got
    queue = []
    for t in got.get("queue") or []:
        pub = public_track(t)
        if pub:
            queue.append(pub)
    return {"ok": True, "current": public_track(got.get("currently_playing")), "queue": queue}


def parse_lrc(raw: str) -> list[dict[str, Any]]:
    """Parse LRC into [{t, text}, ...] sorted by time. Applies [offset:] milliseconds."""
    if not raw:
        return []
    offset_ms = 0
    staged: list[tuple[int, str]] = []
    for line in str(raw).replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        s = line.strip()
        if not s:
            continue
        off = _LRC_OFFSET.match(s)
        if off:
            try:
                offset_ms = int(off.group(1))
            except ValueError:
                offset_ms = 0
            continue
        stamps = list(_LRC_TAG.finditer(s))
        if not stamps:
            continue
        if _LRC_META.match(s) and s.find("]") == s.rfind("]"):
            continue
        text = _LRC_TAG.sub("", s).strip()
        if not text:
            continue
        for m in stamps:
            mins = int(m.group(1))
            secs = int(m.group(2))
            frac = m.group(3) or "0"
            if len(frac) == 1:
                frac_ms = int(frac) * 100
            elif len(frac) == 2:
                frac_ms = int(frac) * 10
            else:
                frac_ms = int(frac[:3].ljust(3, "0"))
            t = mins * 60_000 + secs * 1000 + frac_ms + offset_ms
            staged.append((max(0, t), text))
    staged.sort(key=lambda row: (row[0], row[1]))
    out: list[dict[str, Any]] = []
    seen: set[tuple[int, str]] = set()
    for t, text in staged:
        key = (t, text)
        if key in seen:
            continue
        seen.add(key)
        out.append({"t": t, "text": text})
    return out


def lyrics_cache_key(track_id: str, artist: str, title: str, album: str, duration_ms: int) -> str:
    tid = str(track_id or "").strip()
    if _CACHE_ID.fullmatch(tid):
        return tid
    try:
        dur = int(duration_ms or 0)
    except (TypeError, ValueError):
        dur = 0
    basis = f"{artist}\n{title}\n{album}\n{dur}".encode("utf-8")
    return "h-" + hashlib.sha256(basis).hexdigest()[:24]


def _lyrics_disk_path(key: str) -> Path:
    return LYRICS_CACHE / (key + ".json")


def _lyrics_mem_get(key: str) -> dict[str, Any] | None:
    with _lock:
        row = _lyrics_mem.get(key)
        return dict(row) if isinstance(row, dict) else None


def _lyrics_mem_put(key: str, row: dict[str, Any]) -> None:
    with _lock:
        _lyrics_mem[key] = dict(row)


def _lyrics_disk_get(key: str) -> dict[str, Any] | None:
    data = _read_json(_lyrics_disk_path(key))
    return data or None


def _lyrics_disk_put(key: str, row: dict[str, Any]) -> None:
    try:
        LYRICS_CACHE.mkdir(parents=True, exist_ok=True)
        _atomic_write(_lyrics_disk_path(key), row)
    except OSError:
        pass


def _lrclib_request(path: str, params: dict[str, str]) -> dict[str, Any]:
    q = urllib.parse.urlencode({k: v for k, v in params.items() if v != ""})
    url = f"{LRCLIB_BASE}{path}"
    if q:
        url = url + "?" + q
    req = urllib.request.Request(url, method="GET")
    req.add_header("User-Agent", LRCLIB_UA)
    req.add_header("Lrclib-Client", LRCLIB_UA)
    req.add_header("Accept", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            raw = res.read().decode("utf-8")
            status = res.status
    except urllib.error.HTTPError as e:
        status = e.code
        try:
            e.read()
        except OSError:
            pass
        if status == 404:
            return {"ok": True, "status": 404, "data": None}
        return {"ok": False, "status": status, "error": "lyrics service error"}
    except (OSError, urllib.error.URLError):
        return {"ok": False, "error": "could not reach the lyrics service"}
    try:
        parsed = json.loads(raw) if raw else None
    except ValueError:
        return {"ok": False, "error": "unexpected reply from the lyrics service"}
    return {"ok": True, "status": status, "data": parsed}


def _duration_sec(duration_ms: int) -> str:
    try:
        ms = int(duration_ms or 0)
    except (TypeError, ValueError):
        return ""
    if ms <= 0:
        return ""
    sec = ms / 1000.0
    if sec < 1 or sec > 3600:
        return ""
    if abs(sec - round(sec)) < 0.05:
        return str(int(round(sec)))
    return f"{sec:.3f}".rstrip("0").rstrip(".")


def _norm_name(s: Any) -> str:
    return " ".join(str(s or "").lower().split())


def _search_pick(rows: list[Any], title: str, artist: str, duration_ms: int) -> dict[str, Any] | None:
    title_n = _norm_name(title)
    artist_n = _norm_name(artist)
    try:
        want_sec = (int(duration_ms) / 1000.0) if duration_ms else 0.0
    except (TypeError, ValueError):
        want_sec = 0.0
    best: dict[str, Any] | None = None
    best_score = -1
    for row in rows:
        if not isinstance(row, dict):
            continue
        tn = _norm_name(row.get("trackName") or row.get("name") or "")
        an = _norm_name(row.get("artistName") or "")
        score = 0
        if tn and tn == title_n:
            score += 6
        elif tn and title_n and (title_n in tn or tn in title_n):
            score += 3
        if an and an == artist_n:
            score += 5
        elif an and artist_n and (artist_n in an or an in artist_n):
            score += 2
        try:
            d = float(row.get("duration") or 0)
        except (TypeError, ValueError):
            d = 0.0
        if want_sec and d:
            gap = abs(d - want_sec)
            if gap <= 2:
                score += 3
            elif gap <= 5:
                score += 1
            elif gap > 15:
                score -= 2
        if row.get("syncedLyrics"):
            score += 2
        elif row.get("plainLyrics"):
            score += 1
        elif row.get("instrumental"):
            score += 1
        if score > best_score:
            best, best_score = row, score
    if not best:
        return None
    tn = _norm_name(best.get("trackName") or best.get("name") or "")
    an = _norm_name(best.get("artistName") or "")
    title_ok = bool(tn and title_n and (tn == title_n or title_n in tn or tn in title_n))
    artist_ok = bool(an and artist_n and (an == artist_n or artist_n in an or an in artist_n))
    if title_ok and (artist_ok or best_score >= 8):
        return best
    return None


def _lyrics_payload(
    rec: dict[str, Any] | None,
    track_id: str,
    artist: str,
    title: str,
    album: str,
    duration_ms: int,
) -> dict[str, Any]:
    if not rec:
        return {
            "ok": True,
            "found": False,
            "instrumental": False,
            "message": "No lyrics found",
            "id": track_id,
            "title": title,
            "artist": artist,
            "album": album,
            "duration_ms": duration_ms,
            "synced": [],
            "plain": "",
            "source": "lrclib",
        }
    instrumental = bool(rec.get("instrumental"))
    synced_raw = rec.get("syncedLyrics")
    plain_raw = rec.get("plainLyrics")
    synced = parse_lrc(str(synced_raw)) if isinstance(synced_raw, str) and synced_raw.strip() else []
    plain = str(plain_raw).strip() if isinstance(plain_raw, str) and plain_raw.strip() else ""
    if not plain and synced:
        parts: list[str] = []
        for line in synced:
            if not parts or parts[-1] != line["text"]:
                parts.append(str(line["text"]))
        plain = "\n".join(parts)
    found = (not instrumental) and bool(synced or plain)
    return {
        "ok": True,
        "found": found,
        "instrumental": instrumental,
        "message": "" if found else "No lyrics found",
        "id": track_id,
        "title": title,
        "artist": artist,
        "album": album,
        "duration_ms": duration_ms,
        "synced": synced,
        "plain": plain,
        "source": "lrclib",
    }


def fetch_lyrics(track_id: str, artist: str, title: str, album: str, duration_ms: int) -> dict[str, Any]:
    title = str(title or "").strip()
    artist = str(artist or "").strip()
    album = str(album or "").strip()
    track_id = str(track_id or "").strip()
    try:
        duration_ms = int(duration_ms or 0)
    except (TypeError, ValueError):
        duration_ms = 0
    if not title or not artist:
        return {"ok": False, "error": "need a song title and artist", "found": False}
    key = lyrics_cache_key(track_id, artist, title, album, duration_ms)
    cached = _lyrics_mem_get(key)
    if cached:
        return cached
    cached = _lyrics_disk_get(key)
    if cached and "found" in cached:
        _lyrics_mem_put(key, cached)
        return cached

    dur = _duration_sec(duration_ms)
    attempts: list[dict[str, str]] = []
    base = {"artist_name": artist, "track_name": title}
    if album and dur:
        attempts.append({**base, "album_name": album, "duration": dur})
    if album:
        attempts.append({**base, "album_name": album})
    if dur:
        attempts.append({**base, "duration": dur})
    attempts.append(dict(base))

    rec: dict[str, Any] | None = None
    last_err: dict[str, Any] | None = None
    seen: set[tuple[tuple[str, str], ...]] = set()
    for params in attempts:
        sig = tuple(sorted(params.items()))
        if sig in seen:
            continue
        seen.add(sig)
        got = _lrclib_request("/api/get", params)
        if not got.get("ok"):
            last_err = got
            continue
        if got.get("status") == 404 or got.get("data") is None:
            continue
        data = got.get("data")
        if isinstance(data, dict) and (
            data.get("syncedLyrics") or data.get("plainLyrics") or data.get("instrumental")
        ):
            rec = data
            break

    if rec is None:
        got = _lrclib_request("/api/search", {"track_name": title, "artist_name": artist})
        if not got.get("ok"):
            last_err = got
        else:
            data = got.get("data")
            rows = data if isinstance(data, list) else []
            rec = _search_pick(rows, title, artist, duration_ms)

    if rec is None and last_err and not last_err.get("ok"):
        return {"ok": False, "error": str(last_err.get("error") or "could not reach the lyrics service"), "found": False}

    payload = _lyrics_payload(rec, track_id, artist, title, album, duration_ms)
    _lyrics_mem_put(key, payload)
    _lyrics_disk_put(key, payload)
    return payload


def lyrics_from_player() -> dict[str, Any]:
    if not client_id() or not (load_tokens().get("access_token") or load_tokens().get("refresh_token")):
        return {"ok": False, "error": "Play a song to see lyrics.", "found": False}
    raw = public_player(api("GET", "/me/player"))
    item = raw.get("item") if raw.get("ok") else None
    if not isinstance(item, dict):
        return {"ok": True, "found": False, "message": "Play a song to see lyrics.", "synced": [], "plain": ""}
    artists = item.get("artists") if isinstance(item.get("artists"), list) else []
    artist = str(artists[0] if artists else (item.get("artist") or "")).strip()
    try:
        duration_ms = int(item.get("duration_ms") or 0)
    except (TypeError, ValueError):
        duration_ms = 0
    return fetch_lyrics(
        str(item.get("id") or ""),
        artist,
        str(item.get("title") or ""),
        str(item.get("album") or ""),
        duration_ms,
    )


def lyrics_from_query(qs: dict[str, list[str]]) -> dict[str, Any]:
    def first(*keys: str) -> str:
        for k in keys:
            rows = qs.get(k) or []
            if rows and str(rows[0]).strip():
                return str(rows[0]).strip()
        return ""

    title = first("track_name", "title")
    artist = first("artist_name", "artist")
    album = first("album_name", "album")
    tid = first("id")
    dur_raw = first("duration_ms", "duration")
    duration_ms = 0
    if dur_raw:
        try:
            n = float(dur_raw)
        except ValueError:
            n = 0.0
        if first("duration_ms"):
            duration_ms = int(n)
        elif n > 3600:
            duration_ms = int(n)
        else:
            duration_ms = int(round(n * 1000))
    if title and artist:
        return fetch_lyrics(tid, artist, title, album, duration_ms)
    return lyrics_from_player()


class Handler(BaseHTTPRequestHandler):
    server_version = "SPOT/1"

    def log_message(self, fmt: str, *args: Any) -> None:
        # Never print query strings (the callback carries a one-time code),
        # request bodies, tokens, or a client id.
        path = urllib.parse.urlparse(self.path).path
        if path == "/callback":
            path = "/callback"
        try:
            sys.stderr.write("%s %s %s\n" % (self.address_string(), self.command, path))
        except OSError:
            pass

    def _local(self) -> bool:
        host = self.client_address[0]
        return host in ("127.0.0.1", "::1", "localhost")

    def _send(self, status: int, body: bytes, ctype: str, extra: dict[str, str] | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, status: int, payload: dict[str, Any]) -> None:
        raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        self._send(status, raw, "application/json; charset=utf-8")

    def _text(self, status: int, text: str, extra: dict[str, str] | None = None) -> None:
        self._send(status, text.encode("utf-8"), "text/plain; charset=utf-8", extra)

    def _read_json_body(self) -> dict[str, Any]:
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n < 0 or n > 64_000:
            return {}
        raw = self.rfile.read(n) if n else b""
        try:
            data = json.loads(raw.decode("utf-8") if raw else "{}")
        except (ValueError, UnicodeDecodeError):
            return {}
        return data if isinstance(data, dict) else {}

    def _static(self, rel: str) -> None:
        name = rel.lstrip("/").split("?", 1)[0]
        if name in ("", "/"):
            name = "index.html"
        if name not in (
            "index.html",
            "app.css",
            "app.js",
            "demo-art.svg",
            "signed.html",
            "assets/cart-dark.png",
            "assets/cart-light.png",
        ):
            self._json(404, {"ok": False, "error": "not found"})
            return
        path = SYS / name
        if not path.is_file():
            self._json(404, {"ok": False, "error": "not found"})
            return
        ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if path.suffix == ".js":
            ctype = "text/javascript; charset=utf-8"
        elif path.suffix == ".css":
            ctype = "text/css; charset=utf-8"
        elif path.suffix == ".html":
            ctype = "text/html; charset=utf-8"
        elif path.suffix == ".svg":
            ctype = "image/svg+xml"
        elif path.suffix == ".png":
            ctype = "image/png"
        self._send(200, path.read_bytes(), ctype)

    def _guard(self) -> bool:
        if self._local():
            return True
        self._json(403, {"ok": False, "error": "SPOT only answers on this computer"})
        return False

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        if not self._guard():
            return
        u = urllib.parse.urlparse(self.path)
        path, qs = u.path, urllib.parse.parse_qs(u.query, keep_blank_values=False)
        if path == "/api/health":
            self._json(200, {"ok": True, "sku": SKU, "port": PORT, "bind": HOST})
            return
        if path == "/api/status":
            self._json(200, status_payload())
            return
        if path == "/api/config":
            # The settings form may show the saved id on loopback only.
            self._json(200, {"ok": True, "client_id": client_id(), "redirect_uri": redirect_uri()})
            return
        if path == "/login":
            # Never 302 to Spotify from this path: that lands in the Surface iframe and
            # accounts.spotify.com refuses to be framed. Sign-in is POST /api/login/open.
            self._send(302, b"", "text/plain; charset=utf-8", {"Location": "/signed.html?needbtn=1"})
            return
        if path == "/callback":
            got = finish_login(qs)
            loc = "/signed.html" if got.get("ok") else "/signed.html?error=1"
            self._send(302, b"", "text/plain; charset=utf-8", {"Location": loc})
            return
        if path == "/api/player":
            if not client_id():
                self._json(200, {"ok": True, "setup_needed": True, "signed_in": False, "active": False})
                return
            if not load_tokens().get("access_token") and not load_tokens().get("refresh_token"):
                self._json(200, {"ok": True, "setup_needed": False, "signed_in": False, "active": False})
                return
            self._json(200, {**public_player(api("GET", "/me/player")), "signed_in": True})
            return
        if path == "/api/devices":
            self._json(200, public_devices(api("GET", "/me/player/devices")))
            return
        if path == "/api/lyrics":
            got = lyrics_from_query(qs)
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/library/playlists":
            got = library_playlists()
            self._json(200 if got.get("ok") or got.get("signed_in") is False else 400, got)
            return
        if path.startswith("/api/library/playlist/"):
            got = library_playlist_tracks(path.rsplit("/", 1)[-1])
            self._json(200 if got.get("ok") or got.get("signed_in") is False else 400, got)
            return
        if path == "/api/library/liked":
            got = library_liked()
            self._json(200 if got.get("ok") or got.get("signed_in") is False else 400, got)
            return
        if path == "/api/library/search":
            got = library_search((qs.get("q") or [""])[0])
            self._json(200 if got.get("ok") or got.get("signed_in") is False else 400, got)
            return
        if path == "/api/library/queue":
            got = library_queue()
            self._json(200 if got.get("ok") or got.get("signed_in") is False else 400, got)
            return
        if path in (
            "/",
            "/index.html",
            "/app.css",
            "/app.js",
            "/demo-art.svg",
            "/signed.html",
            "/assets/cart-dark.png",
            "/assets/cart-light.png",
        ):
            self._static(path)
            return
        self._json(404, {"ok": False, "error": "not found"})

    def do_POST(self) -> None:
        if not self._guard():
            return
        path = urllib.parse.urlparse(self.path).path
        body = self._read_json_body()
        if path == "/api/config":
            cid = valid_client_id(body.get("client_id"))
            if not cid:
                self._json(400, {"ok": False, "error": "that does not look like a Spotify Client ID"})
                return
            save_client_id(cid)
            self._json(200, {"ok": True, "client_id_set": True, "redirect_uri": redirect_uri()})
            return
        if path == "/api/login/open":
            if not origin_ok(self):
                self._json(403, {"ok": False, "error": "SPOT only answers on this computer"})
                return
            if not csrf_take(body.get("csrf")):
                self._json(403, {"ok": False, "error": "that sign-in click expired — try again"})
                return
            url = start_login()
            if not url:
                self._json(400, {"ok": False, "error": "Save a Client ID first, then try sign-in again."})
                return
            opened = open_in_browser(url)
            # Only hand the URL back when the OS could not open it (JS may window.open).
            out: dict[str, Any] = {"ok": True, "opened": opened, "csrf": csrf_token()}
            if not opened:
                out["url"] = url
            self._json(200, out)
            return
        if path == "/api/logout":
            clear_tokens()
            self._json(200, {"ok": True, "signed_in": False})
            return
        if path == "/api/library/playlists":
            got = library_create_playlist(body.get("name"))
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/play":
            q = {}
            if body.get("device_id"):
                q["device_id"] = str(body["device_id"])
            payload: dict[str, Any] = {}
            uri = str(body.get("uri") or "").strip()
            context = str(body.get("context_uri") or "").strip()
            if uri:
                if not _SPOTIFY_URI.match(uri):
                    self._json(400, {"ok": False, "error": "that is not a playable Spotify track"})
                    return
                if context and _CONTEXT_URI.match(context):
                    payload = {"context_uri": context, "offset": {"uri": uri}}
                else:
                    payload = {"uris": [uri]}
            elif body.get("liked"):
                liked = api("GET", "/me/tracks", None, {"limit": "50"})
                if not liked.get("ok"):
                    self._json(400, liked)
                    return
                uris = [
                    str(t.get("uri"))
                    for t in _rows_from_items(liked.get("items"))
                    if t.get("uri")
                ]
                if body.get("shuffle"):
                    random.shuffle(uris)
                if not uris:
                    self._json(400, {"ok": False, "error": "no Liked Songs to play"})
                    return
                got = api("PUT", "/me/player/play", {"uris": uris[:50]}, q or None)
                self._json(200 if got.get("ok") else 400, got)
                return
            elif context:
                if not _CONTEXT_URI.match(context):
                    self._json(400, {"ok": False, "error": "that is not a playable Spotify playlist"})
                    return
                else:
                    payload = {"context_uri": context}
            got = api("PUT", "/me/player/play", payload, q or None)
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/queue":
            uri = str(body.get("uri") or "").strip()
            if not _SPOTIFY_URI.match(uri):
                self._json(400, {"ok": False, "error": "that is not a playable Spotify track"})
                return
            got = api("POST", "/me/player/queue", None, {"uri": uri})
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/pause":
            got = api("PUT", "/me/player/pause", {})
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/next":
            got = api("POST", "/me/player/next", {})
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/previous":
            got = api("POST", "/me/player/previous", {})
            self._json(200 if got.get("ok") else 400, got)
            return
        self._json(404, {"ok": False, "error": "not found"})

    def do_PUT(self) -> None:
        if not self._guard():
            return
        path = urllib.parse.urlparse(self.path).path
        body = self._read_json_body()
        if path == "/api/player/volume":
            try:
                pct = int(body.get("percent"))
            except (TypeError, ValueError):
                self._json(400, {"ok": False, "error": "volume needs a number 0–100"})
                return
            pct = max(0, min(100, pct))
            q = {"volume_percent": str(pct)}
            if body.get("device_id"):
                q["device_id"] = str(body["device_id"])
            got = api("PUT", "/me/player/volume", None, q)
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/seek":
            try:
                ms = int(body.get("position_ms"))
            except (TypeError, ValueError):
                self._json(400, {"ok": False, "error": "need a position in milliseconds"})
                return
            q = {"position_ms": str(max(0, ms))}
            got = api("PUT", "/me/player/seek", None, q)
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/shuffle":
            state = "true" if body.get("state", True) else "false"
            got = api("PUT", "/me/player/shuffle", None, {"state": state})
            self._json(200 if got.get("ok") else 400, got)
            return
        if path == "/api/player/device":
            did = str(body.get("device_id") or "").strip()
            if not did:
                self._json(400, {"ok": False, "error": "pick a device"})
                return
            got = api("PUT", "/me/player", {"device_ids": [did], "play": bool(body.get("play", True))})
            self._json(200 if got.get("ok") else 400, got)
            return
        self._json(404, {"ok": False, "error": "not found"})


def main() -> int:
    # Hard rule: loopback only. SPT_HOST is ignored if someone tries to widen it.
    DATA.mkdir(parents=True, exist_ok=True)
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    # Refuse to stay up if we somehow landed on a public address.
    bound = httpd.server_address[0]
    if bound not in ("127.0.0.1", "localhost", "::1"):
        httpd.server_close()
        print("SPOT refuses to bind anywhere but 127.0.0.1", file=sys.stderr)
        return 2
    print(f"SPOT {SKU} on http://{HOST}:{PORT}/ (loopback only)", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
