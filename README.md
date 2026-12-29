<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/banner/callspot-banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/banner/callspot-banner-light.png">
  <img alt="callSPOT: A pocket hi-fi player with synced lyrics for your desk." src="docs/banner/callspot-banner-light.png" width="100%">
</picture>

# SPOT · cc.spt

[![Companion ROM · ROM DECK](https://img.shields.io/badge/Companion%20ROM-ROM%20DECK-6d28d9?style=flat-square&labelColor=b45309)](https://github.com/meandgrok/rom-deck-surface)

**Early-stage production — runs.**

A pocket Spotify remote, by Dani and Grok · ALICE_BOX ([alicebox.io](https://alicebox.io), [dani@alicebox.io](mailto:dani@alicebox.io)), shared as part of [me & grok](https://github.com/meandgrok).

SPOT shows what is playing on your Spotify account and gives you play, pause,
previous, next, seek, volume, and a device picker. It is a remote: the music
keeps playing on whichever Spotify device is active (this PC, your phone, a
speaker), and SPOT controls it. A **Lyrics** button looks up the current song in
[LRCLIB](https://lrclib.net), a free public lyrics library, and highlights the
current line when timed lyrics are available.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/callspot-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/callspot-light.png">
  <img alt="callSPOT previewing its music player with the song Night Window and a list of playlists." src="docs/screenshots/callspot-light.png" width="100%">
</picture>

SPOT only binds to `127.0.0.1` on this computer, never the LAN.

Port: **43250**

## Connecting your Spotify account

SPOT signs in with Spotify's **Authorization Code + PKCE** flow. You only need a
**Client ID**. You never need a client secret, and SPOT never asks for your
Spotify password.

**What you need**

- A **Spotify Premium** account. Spotify requires Premium for playback control, and since February 2026 Spotify also requires the owner of a developer app to have Premium.
- Python 3.9 or newer (standard library only, nothing to install).

**Steps**

1. Start SPOT (see Quick start below) and open [http://127.0.0.1:43250/](http://127.0.0.1:43250/). The first screen is the setup screen.
2. Open the [Spotify developer dashboard](https://developer.spotify.com/dashboard) and sign in with your Spotify account.
3. Click **Create app**. Give it any name and description (for example "SPOT").
4. In **Redirect URIs**, add this exactly, then save:

       http://127.0.0.1:43250/callback

   Use `127.0.0.1`, not `localhost`: Spotify no longer accepts `localhost` as a redirect URI. The setup screen shows this URI with a **Copy** button.
5. If the dashboard asks which APIs the app will use, tick **Web API**.
6. Open the app's overview page and copy its **Client ID** (a 32-character code). Ignore the Client Secret.
7. Back in SPOT, paste the Client ID into the **Client ID** field and click **Save and continue**.
8. Click **Sign in with Spotify**. SPOT opens Spotify's sign-in and approval page in your normal web browser. Log in if asked, approve access, and when the page says "Signed in", close that tab. The SPOT window switches to the player by itself.

After that, SPOT stays signed in: it refreshes its own sign-in, so you do not repeat these steps each time.

**Where your details are kept**

- The Client ID is saved in `data/config.json`.
- The sign-in tokens are saved in `data/tokens.json`.
- Both stay on your own computer inside this folder, are ignored by git, and are never printed in SPOT's logs.
- **Settings** (the gear button) lets you change the Client ID, sign in again, or **Sign out**, which deletes the saved tokens.

**Good to know**

- If you start SPOT on another port with `SPT_PORT`, the Redirect URI changes to `http://127.0.0.1:<port>/callback`. Add that URI to your Spotify app too. The setup screen and Settings always show the URI SPOT is actually using.
- A new Spotify app starts in development mode, which only lets allowlisted users sign in. You, as the app owner, are allowed. If you want another Spotify account to use your app, add it under **User Management** on the app's dashboard page.
- If nothing is playing, open Spotify on this PC, your phone, or another device and start something, then pick that device in SPOT's device list.
- `http://127.0.0.1:43250/?demo=1` shows the player with pretend track data, so you can see the layout before connecting.

## Quick start (standalone)

From the repository root:

```
python run-standalone.py
```

This starts SPOT and opens [http://127.0.0.1:43250/](http://127.0.0.1:43250/) in
your browser. Use `python run-standalone.py --no-open` to start it without
opening a browser, and press Ctrl+C to stop it. On Windows, `run.bat` does the
same thing. You can also run the server directly with
`python prod/spt_sys/server.py`.

Cloned on its own, SPOT needs no shared library: it serves its own page files
from `prod/spt_sys/` and keeps its own `data/` folder. It does not look for or
create any shared `.mypi/` folder.

## Running inside a Pocket ROM Surface

SPOT is a small companion ROM for the ROM Surface Desk, where it opens as a
compact 360×540 window. Link this folder from the desk's **Load** menu the same
way other working folders are linked, then open **SPOT** from the ROM list.
`prod/run-in-deck-host.py` is kept for that setup; it needs the desk's window
host, which is not part of this repository.

Skins are loaded from the desk's skin server on port 43170 when it is running.
Without it, SPOT uses its built-in dark styling.

## Tests

From the repository root:

```
python tests/test_spt.py
python tests/test_spt_login.py
python tests/test_spt_lyrics.py
```

The tests use a throwaway data folder, a scratch port, and mock Spotify and
LRCLIB servers, so they never touch a real Spotify account.

## Layout

| Path | What it is |
|---|---|
| `run-standalone.py` | starts SPOT and opens it in the browser |
| `run.bat` | Windows launcher that calls `run-standalone.py` |
| `prod/spt_sys/server.py` | loopback-only HTTP server, Spotify PKCE sign-in, playback and lyrics |
| `prod/spt_sys/index.html`, `app.js`, `app.css` | the SPOT window: setup, sign-in, player, settings |
| `prod/spt_sys/signed.html` | the page shown in the browser tab after sign-in |
| `prod/spt_sys/demo-art.svg` | placeholder album art for demo mode |
| `prod/run-in-deck-host.py` | launcher for the ROM desk window host (not included here) |
| `rom.manifest` | desk manifest (title, port, window size) |
| `tests/` | headless tests |
| `data/` | your local Client ID, tokens and lyrics cache (created at runtime, ignored by git) |
