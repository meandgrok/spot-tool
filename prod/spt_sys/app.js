/* SPOT · cc.spt — pocket Spotify remote UI */
(function () {
  "use strict";

  var DEMO_TRACK = {
    ok: true,
    signed_in: true,
    active: true,
    is_playing: true,
    progress_ms: 87400,
    item: {
      id: "demo-night-window",
      title: "Night Window",
      artists: ["Mira Quill", "The Desk Chips"],
      artist: "Mira Quill, The Desk Chips",
      album: "Pocket Signals",
      duration_ms: 217000,
      art: "/demo-art.svg"
    },
    device: {
      id: "demo-desk",
      name: "Desk computer",
      type: "Computer",
      volume_percent: 62,
      is_active: true
    }
  };
  var DEMO_DEVICES = [
    DEMO_TRACK.device,
    { id: "demo-phone", name: "Pocket phone", type: "Smartphone", volume_percent: 40, is_active: false }
  ];

  var DEMO_LYRICS = {
    ok: true,
    found: true,
    instrumental: false,
    id: "demo-night-window",
    title: "Night Window",
    artist: "Mira Quill, The Desk Chips",
    album: "Pocket Signals",
    duration_ms: 217000,
    source: "demo",
    plain: "Soft light on the desk\nA window full of night\nThe chips all hum along\nA pocket song, just right\nCount the stars that we can see\nThey blink like little lamps\nHold this note and sing with me\nUntil the morning comes",
    synced: [
      { t: 0, text: "Soft light on the desk" },
      { t: 12000, text: "A window full of night" },
      { t: 24000, text: "The chips all hum along" },
      { t: 36000, text: "A pocket song, just right" },
      { t: 52000, text: "Count the stars that we can see" },
      { t: 72000, text: "They blink like little lamps" },
      { t: 87000, text: "Hold this note and sing with me" },
      { t: 108000, text: "Until the morning comes" }
    ]
  };

  var demo = /(?:\?|&)demo=1(?:&|$)/.test(location.search);
  var state = {
    view: "setup",
    waiting: false,
    csrf: "",
    status: null,
    player: null,
    devices: [],
    tickFrom: 0,
    tickProgress: 0,
    tickDuration: 0,
    ticking: false,
    seeking: false,
    volumeLock: false,
    lyricsOpen: false,
    lyrics: null,
    lyricsTrack: "",
    lyricsLine: -1,
    lyricsHoldUntil: 0,
    lyricsCentered: false,
    lyricsPad: -1,
    lyricsProgScroll: false,
    lyricsProgTimer: 0
  };

  var $ = function (id) { return document.getElementById(id); };

  function show(id) {
    ["view-setup", "view-signin", "view-player", "view-settings", "view-wait"].forEach(function (v) {
      var el = $(v);
      if (el) el.hidden = v !== id;
    });
    state.view = id;
  }

  function banner(msg, kind) {
    var el = $("banner");
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = msg;
    el.dataset.kind = kind || "note";
  }

  function fmt(ms) {
    ms = Math.max(0, Math.floor(Number(ms) || 0) / 1000);
    var m = Math.floor(ms / 60);
    var s = Math.floor(ms % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function json(method, url, body) {
    var opt = { method: method, headers: { "Accept": "application/json" } };
    if (body !== undefined) {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (res) {
      return res.json().catch(function () { return { ok: false, error: "bad reply" }; });
    }).catch(function () {
      return { ok: false, error: "SPOT is not answering" };
    });
  }

  function setUri(uri) {
    if ($("redirect-uri")) $("redirect-uri").textContent = uri;
    if ($("settings-uri")) $("settings-uri").textContent = uri;
  }

  function copyUri() {
    var text = ($("redirect-uri") && $("redirect-uri").textContent) || "";
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { banner("Redirect URI copied."); }, function () {});
    }
  }

  function paintPlayer(p, devices) {
    state.player = p || null;
    var item = (p && p.item) || null;
    var playing = !!(p && p.is_playing && item);
    $("title").textContent = item ? item.title : (p && p.signed_in === false ? "Not signed in" : "Nothing is playing");
    $("artist").textContent = item
      ? (item.artist || "")
      : (demo ? "Demo preview — not your live player" : "Open Spotify on a device, then pick it below.");
    var art = $("art");
    var fb = $("art-fallback");
    if (item && item.art) {
      art.src = item.art;
      art.alt = item.album ? ("Cover of " + item.album) : "";
      art.hidden = false;
      fb.hidden = true;
    } else {
      art.removeAttribute("src");
      art.hidden = true;
      fb.hidden = false;
    }
    var dur = item ? Number(item.duration_ms) || 0 : 0;
    var pos = p ? Number(p.progress_ms) || 0 : 0;
    if (!state.seeking) {
      $("seek").max = "1000";
      $("seek").value = dur ? String(Math.round((pos / dur) * 1000)) : "0";
      $("elapsed").textContent = fmt(pos);
      $("duration").textContent = fmt(dur);
    }
    state.tickFrom = Date.now();
    state.tickProgress = pos;
    state.tickDuration = dur;
    state.ticking = playing;
    var playBtn = $("play");
    playBtn.classList.toggle("is-playing", playing);
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    var vol = p && p.device && p.device.volume_percent;
    if (!state.volumeLock && vol !== null && vol !== undefined) {
      $("volume").value = String(vol);
      $("volume-val").textContent = String(vol);
    }
    var list = devices || state.devices || [];
    state.devices = list;
    var sel = $("device");
    var current = (p && p.device && p.device.id) || sel.value;
    sel.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("option");
      empty.value = "";
      empty.textContent = demo ? "Desk computer" : "No devices yet";
      sel.appendChild(empty);
    } else {
      list.forEach(function (d) {
        var o = document.createElement("option");
        o.value = d.id;
        o.textContent = d.name + (d.is_active ? " (active)" : "");
        if (d.id === current) o.selected = true;
        sel.appendChild(o);
      });
    }
    if (state.lyricsOpen) loadLyrics(item);
  }

  function trackKey(item) {
    if (!item) return "";
    return item.id || ((item.title || "") + "|" + (item.artist || "") + "|" + (item.duration_ms || 0));
  }

  function nowPos() {
    if (!state.ticking) return state.tickProgress;
    return Math.min(state.tickDuration, state.tickProgress + (Date.now() - state.tickFrom));
  }

  function setLyricsOpen(open) {
    state.lyricsOpen = !!open;
    var view = $("view-player");
    var btn = $("lyrics-btn");
    var panel = $("lyrics-panel");
    if (view) view.classList.toggle("is-lyrics", state.lyricsOpen);
    if (btn) {
      btn.classList.toggle("is-open", state.lyricsOpen);
      btn.setAttribute("aria-pressed", state.lyricsOpen ? "true" : "false");
      btn.textContent = state.lyricsOpen ? "Hide lyrics" : "Lyrics";
    }
    if (panel) panel.hidden = !state.lyricsOpen;
    if (state.lyricsOpen) {
      loadLyrics(state.player && state.player.item);
    }
  }

  function loadLyrics(item) {
    var key = trackKey(item);
    if (!item) {
      state.lyrics = { ok: true, found: false, message: "Play a song to see lyrics." };
      state.lyricsTrack = "";
      state.lyricsLine = -1;
      renderLyrics();
      return Promise.resolve();
    }
    if (state.lyricsTrack === key && state.lyrics && !state.lyrics.loading) {
      highlightLyrics(nowPos());
      return Promise.resolve();
    }
    state.lyricsTrack = key;
    state.lyrics = { loading: true };
    state.lyricsLine = -1;
    renderLyrics();
    if (demo) {
      state.lyrics = DEMO_LYRICS;
      renderLyrics();
      highlightLyrics(nowPos());
      return Promise.resolve();
    }
    var q = [];
    if (item.id) q.push("id=" + encodeURIComponent(item.id));
    if (item.title) q.push("track_name=" + encodeURIComponent(item.title));
    var artist = (item.artists && item.artists[0]) || item.artist || "";
    if (artist) q.push("artist_name=" + encodeURIComponent(artist));
    if (item.album) q.push("album_name=" + encodeURIComponent(item.album));
    if (item.duration_ms) q.push("duration_ms=" + encodeURIComponent(String(item.duration_ms)));
    return json("GET", "/api/lyrics?" + q.join("&")).then(function (got) {
      if (trackKey((state.player && state.player.item) || item) !== key) return;
      state.lyrics = got || { ok: false, found: false, message: "No lyrics found" };
      renderLyrics();
      highlightLyrics(nowPos());
    });
  }

  function renderLyrics() {
    var body = $("lyrics-body");
    if (!body) return;
    body.innerHTML = "";
    var got = state.lyrics;
    if (!got || got.loading) {
      var wait = document.createElement("p");
      wait.className = "lyrics-empty";
      wait.textContent = "Looking up lyrics…";
      body.appendChild(wait);
      return;
    }
    if (!got.ok && got.error && !got.found) {
      var err = document.createElement("p");
      err.className = "lyrics-empty";
      err.textContent = got.error;
      body.appendChild(err);
      return;
    }
    var synced = (got.synced && got.synced.length) ? got.synced : null;
    if (got.found && synced) {
      synced.forEach(function (line, i) {
        var el = document.createElement("div");
        el.className = "lyrics-line";
        el.setAttribute("data-i", String(i));
        el.textContent = line.text;
        body.appendChild(el);
      });
      state.lyricsLine = -1;
      state.lyricsCentered = false;
      state.lyricsPad = -1;
      return;
    }
    if (got.found && got.plain) {
      var plain = document.createElement("p");
      plain.className = "lyrics-plain";
      plain.textContent = got.plain;
      body.appendChild(plain);
      return;
    }
    var empty = document.createElement("p");
    empty.className = "lyrics-empty";
    empty.textContent = got.message || "No lyrics found";
    body.appendChild(empty);
  }

  var LYRICS_HOLD_MS = 4000;

  function syncLyricsPadding() {
    var panel = $("lyrics-panel");
    var body = $("lyrics-body");
    if (!panel || !body || panel.hidden) return;
    var pad = Math.max(0, Math.round(panel.clientHeight * 0.5));
    if (state.lyricsPad === pad && body.style.paddingTop === pad + "px") return;
    state.lyricsPad = pad;
    body.style.paddingTop = pad + "px";
    body.style.paddingBottom = pad + "px";
    state.lyricsCentered = false;
  }

  function endLyricsProgScroll() {
    state.lyricsProgScroll = false;
    if (state.lyricsProgTimer) {
      clearTimeout(state.lyricsProgTimer);
      state.lyricsProgTimer = 0;
    }
  }

  function scrollLyricsLine(el) {
    var panel = $("lyrics-panel");
    if (!panel || !el) return;
    var panelRect = panel.getBoundingClientRect();
    var lineRect = el.getBoundingClientRect();
    var relTop = (lineRect.top - panelRect.top - (panel.clientTop || 0)) + panel.scrollTop;
    var next = relTop - (panel.clientHeight / 2) + (lineRect.height / 2);
    var max = Math.max(0, panel.scrollHeight - panel.clientHeight);
    var top = Math.max(0, Math.min(max, next));
    state.lyricsProgScroll = true;
    if (state.lyricsProgTimer) clearTimeout(state.lyricsProgTimer);
    state.lyricsProgTimer = setTimeout(endLyricsProgScroll, 500);
    if (typeof panel.scrollTo === "function") {
      panel.scrollTo({ top: top, left: 0, behavior: "smooth" });
    } else {
      panel.scrollTop = top;
      endLyricsProgScroll();
    }
  }

  function highlightLyrics(pos) {
    var got = state.lyrics;
    var synced = got && got.synced && got.synced.length ? got.synced : null;
    if (!synced) return;
    var i = -1;
    var n;
    for (n = 0; n < synced.length; n++) {
      if (Number(synced[n].t) <= pos) i = n;
      else break;
    }
    var body = $("lyrics-body");
    if (!body) return;
    if (i !== state.lyricsLine) {
      var prev = body.querySelector(".lyrics-line.is-now");
      if (prev) prev.classList.remove("is-now");
      state.lyricsLine = i;
      state.lyricsCentered = false;
    }
    if (i < 0) return;
    var el = body.querySelector('.lyrics-line[data-i="' + i + '"]');
    if (!el) return;
    if (!el.classList.contains("is-now")) el.classList.add("is-now");
    syncLyricsPadding();
    if (Date.now() < (state.lyricsHoldUntil || 0)) return;
    if (state.lyricsCentered) return;
    scrollLyricsLine(el);
    state.lyricsCentered = true;
  }

  function tick() {
    if (state.view !== "view-player") return;
    var pos;
    if (state.seeking) {
      var dur = state.tickDuration || 0;
      pos = dur ? Math.round((Number($("seek").value) / 1000) * dur) : 0;
    } else {
      pos = nowPos();
      if (state.ticking) {
        $("seek").value = state.tickDuration ? String(Math.round((pos / state.tickDuration) * 1000)) : "0";
        $("elapsed").textContent = fmt(pos);
      }
    }
    if (state.lyricsOpen) highlightLyrics(pos);
  }

  function routeFromStatus(st) {
    state.status = st;
    if (st && st.csrf) state.csrf = st.csrf;
    if (st && st.redirect_uri) setUri(st.redirect_uri);
    if (demo) {
      show("view-player");
      paintPlayer(DEMO_TRACK, DEMO_DEVICES);
      banner("Preview with pretend data. This is not controlling Spotify.");
      return;
    }
    if (st && st.signed_in) {
      state.waiting = false;
      if (state.view === "view-settings") return;
      show("view-player");
      return;
    }
    if (state.waiting) {
      show("view-wait");
      return;
    }
    if (state.view === "view-settings") return;
    if (!st || st.setup_needed || !st.client_id_set) {
      show("view-setup");
      return;
    }
    show("view-signin");
  }

  function refreshStatus() {
    if (demo) {
      routeFromStatus({ ok: true, client_id_set: true, signed_in: true, setup_needed: false, redirect_uri: "http://127.0.0.1:43250/callback" });
      return Promise.resolve();
    }
    return json("GET", "/api/status").then(routeFromStatus);
  }

  function refreshPlayer() {
    if (demo) {
      paintPlayer(Object.assign({}, DEMO_TRACK, { progress_ms: DEMO_TRACK.progress_ms }), DEMO_DEVICES);
      return Promise.resolve();
    }
    if (state.view !== "view-player") return Promise.resolve();
    return Promise.all([json("GET", "/api/player"), json("GET", "/api/devices")]).then(function (rows) {
      var player = rows[0];
      var devices = (rows[1] && rows[1].devices) || [];
      if (player && player.signed_in === false && !player.active) {
        show("view-signin");
        banner("Session ended. Sign in again.");
        return;
      }
      if (player && player.setup_needed) {
        show("view-setup");
        return;
      }
      if (player && player.ok) paintPlayer(player, devices);
      else if (player && player.error) banner(player.error);
    });
  }

  function act(method, url, body) {
    if (demo) {
      if (url.indexOf("/play") >= 0 && url.indexOf("player/play") >= 0) DEMO_TRACK.is_playing = true;
      if (url.indexOf("/pause") >= 0) DEMO_TRACK.is_playing = false;
      if (url.indexOf("/next") >= 0) DEMO_TRACK.item.title = "Next Signal";
      if (url.indexOf("/previous") >= 0) DEMO_TRACK.item.title = "Last Signal";
      if (url.indexOf("/volume") >= 0 && body && body.percent !== undefined) {
        DEMO_TRACK.device.volume_percent = body.percent;
      }
      if (url.indexOf("/device") >= 0 && body && body.device_id) {
        DEMO_DEVICES.forEach(function (d) { d.is_active = d.id === body.device_id; });
        DEMO_TRACK.device = DEMO_DEVICES.filter(function (d) { return d.id === body.device_id; })[0] || DEMO_TRACK.device;
      }
      if (url.indexOf("/seek") >= 0 && body && body.position_ms !== undefined) {
        DEMO_TRACK.progress_ms = body.position_ms;
      }
      paintPlayer(DEMO_TRACK, DEMO_DEVICES);
      return Promise.resolve({ ok: true });
    }
    return json(method, url, body).then(function (got) {
      if (!got.ok && got.error) banner(got.error);
      return refreshPlayer();
    });
  }

  function startLogin() {
    if (demo) {
      banner("Preview only — nothing to sign in to.");
      return Promise.resolve();
    }
    var go = function () {
    state.waiting = true;
    show("view-wait");
    banner("");
    return json("POST", "/api/login/open", { csrf: state.csrf }).then(function (got) {
      if (got && got.csrf) state.csrf = got.csrf;
      if (!got.ok) {
        state.waiting = false;
        banner(got.error || "Could not start sign-in.");
        return refreshStatus();
      }
      if (!got.opened && got.url) {
        window.open(got.url, "_blank");
      }
      if (!got.opened && !got.url) {
        state.waiting = false;
        banner("Could not open your browser. Try again.");
        return refreshStatus();
      }
    });
    };
    if (state.csrf) return go();
    return refreshStatus().then(go);
  }

  function openSettings() {
    show("view-settings");
    banner("");
    if (demo) {
      $("settings-id").value = "";
      $("settings-id").placeholder = "Hidden in preview";
      return;
    }
    json("GET", "/api/config").then(function (got) {
      if (got.redirect_uri) setUri(got.redirect_uri);
      $("settings-id").value = got.client_id || "";
    });
  }

  function saveId(input, after) {
    var cid = (input.value || "").trim();
    if (demo) {
      banner("Preview only — the Client ID was not saved.");
      return;
    }
    json("POST", "/api/config", { client_id: cid }).then(function (got) {
      if (!got.ok) {
        banner(got.error || "Could not save that id.");
        return;
      }
      if (got.redirect_uri) setUri(got.redirect_uri);
      banner("Client ID saved.");
      refreshStatus().then(function () { if (after) after(); });
    });
  }

  $("signin-btn").addEventListener("click", startLogin);
  $("settings-signin").addEventListener("click", startLogin);
  $("wait-retry").addEventListener("click", startLogin);
  $("settings-btn").addEventListener("click", openSettings);
  $("copy-uri").addEventListener("click", copyUri);
  $("copy-uri-2").addEventListener("click", copyUri);
  $("change-id").addEventListener("click", openSettings);
  $("back-player").addEventListener("click", function () {
    banner("");
    if (demo) { show("view-player"); return; }
    state.view = "view-player";
    refreshStatus().then(refreshPlayer);
  });
  $("setup-form").addEventListener("submit", function (e) {
    e.preventDefault();
    saveId($("client-id"), function () {});
  });
  $("settings-form").addEventListener("submit", function (e) {
    e.preventDefault();
    saveId($("settings-id"));
  });
  $("logout").addEventListener("click", function () {
    if (demo) { banner("Preview only — nothing to sign out of."); return; }
    json("POST", "/api/logout", {}).then(function () {
      banner("Signed out.");
      refreshStatus();
    });
  });
  $("play").addEventListener("click", function () {
    var on = $("play").classList.contains("is-playing");
    act("POST", on ? "/api/player/pause" : "/api/player/play", {});
  });
  $("prev").addEventListener("click", function () { act("POST", "/api/player/previous", {}); });
  $("next").addEventListener("click", function () { act("POST", "/api/player/next", {}); });
  $("volume").addEventListener("input", function () {
    state.volumeLock = true;
    $("volume-val").textContent = $("volume").value;
  });
  $("volume").addEventListener("change", function () {
    var pct = Number($("volume").value);
    act("PUT", "/api/player/volume", { percent: pct }).then(function () {
      state.volumeLock = false;
    });
  });
  $("seek").addEventListener("mousedown", function () { state.seeking = true; });
  $("seek").addEventListener("touchstart", function () { state.seeking = true; });
  $("seek").addEventListener("change", function () {
    var dur = state.tickDuration || (state.player && state.player.item && state.player.item.duration_ms) || 0;
    var ms = Math.round((Number($("seek").value) / 1000) * dur);
    state.seeking = false;
    act("PUT", "/api/player/seek", { position_ms: ms });
  });
  $("device").addEventListener("change", function () {
    var id = $("device").value;
    if (!id) return;
    act("PUT", "/api/player/device", { device_id: id, play: true });
  });
  $("lyrics-btn").addEventListener("click", function () {
    setLyricsOpen(!state.lyricsOpen);
  });
  $("seek").addEventListener("input", function () {
    if (!state.lyricsOpen) return;
    var dur = state.tickDuration || 0;
    var ms = dur ? Math.round((Number($("seek").value) / 1000) * dur) : 0;
    highlightLyrics(ms);
  });
  (function bindLyricsPanel() {
    var panel = $("lyrics-panel");
    if (!panel) return;
    var onUser = function () {
      if (state.lyricsProgScroll) return;
      state.lyricsHoldUntil = Date.now() + LYRICS_HOLD_MS;
      state.lyricsCentered = false;
    };
    panel.addEventListener("wheel", onUser, { passive: true });
    panel.addEventListener("touchstart", onUser, { passive: true });
    panel.addEventListener("pointerdown", onUser);
    panel.addEventListener("scroll", onUser, { passive: true });
    panel.addEventListener("scrollend", endLyricsProgScroll);
  })();
  window.addEventListener("resize", function () {
    if (!state.lyricsOpen) return;
    state.lyricsPad = -1;
    state.lyricsCentered = false;
    syncLyricsPadding();
  });

  setInterval(tick, 250);
  setInterval(function () {
    if (demo || document.visibilityState !== "visible") return;
    if (state.waiting || state.view === "view-wait") refreshStatus().then(refreshPlayer);
    else if (state.view === "view-player") refreshPlayer();
  }, 1000);

  refreshStatus().then(refreshPlayer);
})();
