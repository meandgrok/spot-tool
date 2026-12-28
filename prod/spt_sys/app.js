/* SPOT · cc.spt — Posh SPOT UI (Rosewood OS v1) */
(function () {
  "use strict";

  /* ------------------------------------------------------------ demo data */
  function artFor(a, b, c) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs>' +
      '<rect width="80" height="80" fill="url(#g)"/><circle cx="54" cy="26" r="11" fill="' + c + '" fill-opacity=".75"/>' +
      '<path d="M0 62c14-10 26-4 40-12s26-2 40-10v40H0z" fill="#0B101A" fill-opacity=".38"/></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  var DEMO_TRACKS = [
    { id: "demo-night-window", uri: "spotify:track:demonightwindow00001", title: "Night Window", artists: ["Mira Quill", "The Desk Chips"], artist: "Mira Quill, The Desk Chips", album: "Pocket Signals", duration_ms: 217000, art: "/demo-art.svg" },
    { id: "demo-glass-harbor", uri: "spotify:track:demoglassharbor00001", title: "Glass Harbor", artists: ["Mira Quill"], artist: "Mira Quill", album: "Pocket Signals", duration_ms: 197000, art: artFor("#C98A8F", "#6E4A63", "#F3D6B0") },
    { id: "demo-last-signal", uri: "spotify:track:demolastsignal000001", title: "Last Signal", artists: ["Mira Quill", "The Desk Chips"], artist: "Mira Quill, The Desk Chips", album: "Pocket Signals", duration_ms: 174000, art: artFor("#3E9C9A", "#1E4F63", "#BFE6DF") },
    { id: "demo-warm-brass", uri: "spotify:track:demowarmbrass0000001", title: "Warm Brass Radio", artists: ["Sable & Pine"], artist: "Sable & Pine", album: "Late Desk", duration_ms: 228000, art: artFor("#8E7BC4", "#3F3568", "#E7D7A8") },
    { id: "demo-velvet", uri: "spotify:track:demovelvettelem00001", title: "Velvet Telemetry", artists: ["The Desk Chips"], artist: "The Desk Chips", album: "Late Desk", duration_ms: 203000, art: artFor("#C9A24E", "#6B4E1E", "#F6E3B0") },
    { id: "demo-quiet-cartridge", uri: "spotify:track:demoquietcartr000001", title: "Quiet Cartridge", artists: ["Linden House"], artist: "Linden House", album: "Night Drive", duration_ms: 246000, art: artFor("#6F8FB8", "#2B3D5C", "#D9E3F0") },
    { id: "demo-paper-moon", uri: "spotify:track:demopapermoon0000001", title: "Paper Moon Desk", artists: ["Linden House"], artist: "Linden House", album: "Night Drive", duration_ms: 189000, art: artFor("#B8836A", "#5A3A30", "#F0D9C4") }
  ];
  function demoTrack(id) { return DEMO_TRACKS.filter(function (t) { return t.id === id; })[0]; }

  var DEMO_PLAYLISTS = [
    { id: "liked", name: "Liked Songs", liked: true, tracks: ["demo-night-window", "demo-glass-harbor", "demo-warm-brass", "demo-paper-moon", "demo-quiet-cartridge"] },
    { id: "late-desk", name: "Late Desk", tracks: ["demo-warm-brass", "demo-velvet", "demo-night-window", "demo-paper-moon"] },
    { id: "pocket-signals", name: "Pocket Signals", tracks: ["demo-night-window", "demo-glass-harbor", "demo-last-signal"] },
    { id: "night-drive", name: "Night Drive", tracks: ["demo-quiet-cartridge", "demo-paper-moon", "demo-last-signal", "demo-velvet"] }
  ];

  var DEMO_TRACK = {
    ok: true,
    signed_in: true,
    active: true,
    is_playing: true,
    progress_ms: 87400,
    item: DEMO_TRACKS[0],
    device: { id: "demo-desk", name: "CommandStation9", type: "Computer", volume_percent: 62, is_active: true }
  };
  var DEMO_DEVICES = [
    DEMO_TRACK.device,
    { id: "demo-phone", name: "Pocket phone", type: "Smartphone", volume_percent: 40, is_active: false }
  ];
  var demoQueue = ["demo-glass-harbor", "demo-last-signal", "demo-warm-brass", "demo-velvet", "demo-quiet-cartridge"];
  var demoOrder = ["demo-night-window", "demo-glass-harbor", "demo-last-signal", "demo-warm-brass", "demo-velvet", "demo-quiet-cartridge", "demo-paper-moon"];
  var demoVolBeforeMute = 62;

  var NIGHT_WINDOW_LYRICS = {
    ok: true, found: true, instrumental: false, id: "demo-night-window", source: "demo",
    plain: "Soft light on the desk\nA window full of night\nThe chips all hum along\nA pocket song, just right\nCount the stars that we can see\nThey blink like little lamps\nHold this note and sing with me\nUntil the morning comes\nSoft light on the desk again",
    synced: [
      { t: 0, text: "Soft light on the desk" },
      { t: 12000, text: "A window full of night" },
      { t: 24000, text: "The chips all hum along" },
      { t: 36000, text: "A pocket song, just right" },
      { t: 52000, text: "Count the stars that we can see" },
      { t: 72000, text: "They blink like little lamps" },
      { t: 87000, text: "Hold this note and sing with me" },
      { t: 108000, text: "Until the morning comes" },
      { t: 132000, text: "Soft light on the desk again" }
    ]
  };
  var DEMO_LYRIC_SETS = {
    "demo-glass-harbor": ["Harbor lights on the glass", "Every window holds a tide", "We lean into the quiet", "And let the water decide", "Glass harbor, carry me home"],
    "demo-last-signal": ["One last signal in the dark", "Blinking soft across the park", "If you hear it, answer low", "I will follow where you go"],
    "demo-warm-brass": ["Turn the dial to warm brass", "Let the evening slowly pass", "Horns like honey, low and wide", "Stay a little by my side"],
    "demo-velvet": ["Velvet telemetry", "Counting stars in binary", "Soft machines and softer light", "Sending love across the night"],
    "demo-quiet-cartridge": ["Slide the cartridge in so slow", "Let the little pixels glow", "Quiet rooms and quiet play", "Keep the noisy world away"],
    "demo-paper-moon": ["Paper moon above the desk", "Folded neat in silver dress", "Write me letters, fold them small", "Hang them where the lamplight falls"]
  };
  function demoLyricsFor(item) {
    if (!item) return { ok: true, found: false, message: "Play a song to see lyrics." };
    if (item.id === "demo-night-window") return NIGHT_WINDOW_LYRICS;
    var lines = DEMO_LYRIC_SETS[item.id];
    if (!lines) return { ok: true, found: false, message: "No lyrics found" };
    var step = Math.floor((item.duration_ms - 20000) / lines.length);
    return {
      ok: true, found: true, id: item.id, source: "demo", plain: lines.join("\n"),
      synced: lines.map(function (t, i) { return { t: i * step, text: t }; })
    };
  }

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
    lastVolume: 50,
    lyricsOpen: false,
    lyrics: null,
    lyricsTrack: "",
    lyricsLine: -1,
    lyricsHoldUntil: 0,
    lyricsCentered: false,
    lyricsPad: -1,
    lyricsProgScroll: false,
    lyricsProgTimer: 0,
    drawerOpen: false,
    drawerTab: "library",
    settingsOpen: false,
    settingsReturn: "",
    devicePopOpen: false,
    deviceAnchor: null,
    chip: "liked",
    libraryView: "browse",
    lyricsReturnTab: "library",
    openPlaylist: null,
    searchQuery: "",
    searchTimer: 0,
    playlists: null,
    libraryError: null,
    listCache: {},
    queue: null,
    ctxRow: null,
    wide: false
  };

  var $ = function (id) { return document.getElementById(id); };
  var WIDE_AT = 660;

  function isWide() { return window.innerWidth >= WIDE_AT; }

  function icon(name) {
    return '<svg class="ic" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }

  /* ------------------------------------------------------------ views */
  function show(id) {
    if (id === "view-settings") { openSettings(); return; }
    ["view-setup", "view-signin", "view-player", "view-wait"].forEach(function (v) {
      var el = $(v);
      if (el) el.hidden = v !== id;
    });
    state.view = id;
    if (id !== "view-player") { closeSettings(); closeDrawerHard(); }
  }

  /* Persistent notice (auth / re-login only). Lives in normal flow with a dismiss
     button, so it pushes content down and never overlaps the album art. */
  function banner(msg, kind) {
    var el = $("banner");
    if (!msg) {
      el.hidden = true;
      $("banner-text").textContent = "";
      return;
    }
    el.hidden = false;
    $("banner-text").textContent = msg;
    el.dataset.kind = kind || "note";
  }

  /* Transient command failures (e.g. "Restriction violated") -> auto-dismissing
     Rosewood toast. Any later successful command clears it. */
  function friendlyError(msg) {
    msg = String(msg || "");
    if (/restriction violated/i.test(msg)) {
      var d = activeDevice();
      var name = d && d.name ? d.name : "This device";
      return name + " blocks remote control from the Spotify Web API — switch device to control here";
    }
    return msg;
  }
  function commandFailed(msg) {
    toast(friendlyError(msg || "Player command failed."), "error");
  }

  var toastTimer = 0;
  function isHosted() {
    try {
      return !!(
        (window.RosewoodToast && window.RosewoodToast.hosted) ||
        document.documentElement.getAttribute("data-rosewood-hosted") === "true" ||
        (window.parent && window.parent !== window)
      );
    } catch (e) { return false; }
  }
  function toast(msg, kind) {
    var el = $("toast");
    if (!msg) { if (el) { el.hidden = true; el.classList.remove("is-error"); } return; }
    var k = kind || "info";
    if (isHosted()) {
      if (el) { el.hidden = true; el.classList.remove("is-error"); }
      try {
        if (window.RosewoodToast && window.RosewoodToast.hosted && typeof window.RosewoodToast.show === "function") {
          window.RosewoodToast.show(msg, { kind: k, source: "callSPOT" });
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: "rosewood:toast", message: msg, kind: k, rom: "cc.spt", source: "callSPOT" }, "*");
        }
      } catch (e) {}
      return;
    }
    el.textContent = msg;
    el.classList.toggle("is-error", k === "error");
    el.hidden = false;
    placeToast();
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; el.classList.remove("is-error"); }, kind === "error" ? 4200 : 2200);
  }

  /* Toast sits top-right inside the right pane (wide) or under the top bar (compact),
     never over the left-pane volume readout or the bottom track rows. */
  function placeToast() {
    var el = $("toast");
    if (!el || el.hidden) return;
    var drawer = $("drawer");
    if (isWide() && drawer && !drawer.hidden && state.view === "view-player") {
      var dr = drawer.getBoundingClientRect();
      var head = drawer.querySelector(".drawer-head");
      var top = head ? head.getBoundingClientRect().bottom + 10 : dr.top + 52;
      el.style.top = Math.round(top) + "px";
      el.style.right = Math.round(Math.max(12, window.innerWidth - dr.right + 16)) + "px";
      el.style.maxWidth = Math.round(Math.max(160, dr.width - 32)) + "px";
    } else {
      var bar = document.querySelector(".rw-win-bar");
      var b = bar && bar.offsetParent !== null ? bar.getBoundingClientRect().bottom : 0;
      el.style.top = Math.round(b + 10) + "px";
      el.style.right = "12px";
      el.style.maxWidth = "calc(100vw - 24px)";
    }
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

  function copyText(text, okMsg) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { toast("Could not copy."); });
    } else {
      toast("Could not copy.");
    }
  }

  function copyUri() {
    copyText(($("redirect-uri") && $("redirect-uri").textContent) || "", "Redirect URI copied.");
  }

  function currentItem() { return (state.player && state.player.item) || null; }
  function hasTrack() { return !!currentItem(); }

  function setArt(img, fb, item) {
    if (item && item.art) {
      if (img.getAttribute("src") !== item.art) img.src = item.art;
      img.alt = item.album ? ("Cover of " + item.album) : "";
      img.hidden = false;
      fb.hidden = true;
    } else {
      img.removeAttribute("src");
      img.hidden = true;
      fb.hidden = false;
    }
  }

  function activeDevice() {
    var p = state.player;
    if (p && p.device && p.device.name) return p.device;
    var list = state.devices || [];
    for (var i = 0; i < list.length; i++) if (list[i].is_active) return list[i];
    return null;
  }

  function paintPlayer(p, devices) {
    state.player = p || null;
    var item = (p && p.item) || null;
    var playing = !!(p && p.is_playing && item);
    var title = item ? item.title : (p && p.signed_in === false ? "Not signed in" : "Nothing is playing");
    var artist = item
      ? (item.artist || "")
      : (demo ? "Demo preview — not your live player" : "Open Spotify on a device, then pick it below.");
    $("title").textContent = title;
    $("artist").textContent = artist;
    $("mini-title").textContent = title;
    $("mini-artist").textContent = artist;
    setArt($("art"), $("art-fallback"), item);
    setArt($("mini-art"), $("mini-art-fallback"), item);
    var album = item && item.album ? item.album : (demo ? "Pocket Signals" : "SPOT");
    $("album-name").textContent = album;
    $("live-dot").classList.toggle("is-idle", !playing);

    var dur = item ? Number(item.duration_ms) || 0 : 0;
    var pos = p ? Number(p.progress_ms) || 0 : 0;
    if (!state.seeking) {
      $("seek").max = "1000";
      $("seek").value = dur ? String(Math.round((pos / dur) * 1000)) : "0";
      $("elapsed").textContent = fmt(pos);
      $("duration").textContent = fmt(dur);
      paintScrub(dur ? pos / dur : 0);
    }
    state.tickFrom = Date.now();
    state.tickProgress = pos;
    state.tickDuration = dur;
    state.ticking = playing;
    var playBtn = $("play");
    playBtn.classList.toggle("is-playing", playing);
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    playBtn.setAttribute("data-rw-tip", playing ? "Pause (Space)" : "Play (Space)");
    var vol = p && p.device && p.device.volume_percent;
    if (!state.volumeLock && vol !== null && vol !== undefined) {
      $("volume").value = String(vol);
      $("volume-val").textContent = String(vol);
      if (vol > 0) state.lastVolume = vol;
      paintVol(vol);
    }
    var list = devices || state.devices || [];
    state.devices = list;
    var sel = $("device");
    var current = (p && p.device && p.device.id) || sel.value;
    sel.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("option");
      empty.value = "";
      empty.textContent = demo ? "CommandStation9" : "No devices yet";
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
    var dev = activeDevice();
    $("speaker-dot").hidden = !dev;
    $("speaker-btn").setAttribute("data-rw-tip", dev ? ("● " + dev.name) : "Switch device");
    var pill = $("dev-pill");
    if (dev && isWide()) {
      pill.hidden = false;
      $("dev-pill-name").textContent = dev.name;
    } else {
      pill.hidden = true;
    }
    if (state.devicePopOpen) renderDevicePop();
    applyRestrictions();
    if (lyricsVisible()) loadLyrics(item);
    refreshPlayingRows();
  }

  /* ------------------------------------------------ restricted devices */
  /* Spotify marks some Connect devices (Sonos, some Bluetooth/speaker bridges) as
     is_restricted, and reports per-action refusals in playback actions.disallows.
     Unavailable controls stay in place but are cleanly disabled, with a custom
     Rosewood tooltip explaining why (never a native title attribute). */
  function deviceRestricted() {
    var d = activeDevice();
    if (!d) return false;
    if (d.is_restricted) return true;
    var list = state.devices || [];
    for (var i = list.length - 1; i >= 0; i--) {
      if ((d.id && list[i].id === d.id) || (!d.id && list[i].name === d.name)) return !!list[i].is_restricted;
    }
    return false;
  }
  function restrictedWhy(what) {
    var d = activeDevice();
    var name = d && d.name ? d.name : "This device";
    return name + " blocks remote " + what + " from the Spotify Web API — switch device to control here";
  }
  function controlBlocked(kind) {
    var p = state.player || {};
    var dis = p.disallows || {};
    if (deviceRestricted()) return true;
    if (kind === "volume") {
      var d = activeDevice();
      return !!(dis.changing_volume || (d && d.supports_volume === false));
    }
    if (kind === "seek") return !!dis.seeking;
    if (kind === "next") return !!dis.skipping_next;
    if (kind === "prev") return !!dis.skipping_prev;
    if (kind === "play") return !!(p.is_playing ? dis.pausing : dis.resuming);
    return false;
  }
  function markBlocked(el, blocked, tip, baseTip) {
    if (!el) return;
    el.classList.toggle("is-blocked", !!blocked);
    el.setAttribute("aria-disabled", blocked ? "true" : "false");
    if (el.tagName === "INPUT") el.disabled = !!blocked;
    el.setAttribute("data-rw-tip", blocked ? tip : baseTip);
  }
  function applyRestrictions() {
    var playing = $("play").classList.contains("is-playing");
    markBlocked($("play"), controlBlocked("play"), restrictedWhy("playback control"), playing ? "Pause (Space)" : "Play (Space)");
    markBlocked($("prev"), controlBlocked("prev"), restrictedWhy("skipping"), "Previous (←)");
    markBlocked($("next"), controlBlocked("next"), restrictedWhy("skipping"), "Next (→)");
    var volBlocked = controlBlocked("volume");
    markBlocked($("volume"), volBlocked, restrictedWhy("volume"), "Volume");
    markBlocked($("mute-btn"), volBlocked, restrictedWhy("volume"), Number($("volume").value) === 0 ? "Unmute" : "Mute");
    $("volume").closest(".vol-row").classList.toggle("is-blocked", volBlocked);
    if (volBlocked) $("volume").closest(".vol-wrap").setAttribute("data-rw-tip", restrictedWhy("volume"));
    else $("volume").closest(".vol-wrap").removeAttribute("data-rw-tip");
    var seekBlocked = controlBlocked("seek");
    markBlocked($("seek"), seekBlocked, restrictedWhy("seeking"), "Track position");
    $("seek").closest(".scrub-wrap").classList.toggle("is-blocked", seekBlocked);
    if (seekBlocked) $("seek").closest(".scrub-wrap").setAttribute("data-rw-tip", restrictedWhy("seeking"));
    else $("seek").closest(".scrub-wrap").removeAttribute("data-rw-tip");
    var pill = $("dev-pill");
    pill.classList.toggle("is-restricted", deviceRestricted());
    if (deviceRestricted()) pill.setAttribute("data-rw-tip", restrictedWhy("control"));
    else pill.removeAttribute("data-rw-tip");
  }
  function guardControl(kind, what) {
    if (!controlBlocked(kind)) return false;
    toast(restrictedWhy(what), "error");
    return true;
  }

  function paintScrub(frac) {
    frac = Math.max(0, Math.min(1, frac || 0));
    $("scrub-fill").style.width = (frac * 100) + "%";
    $("scrub-thumb").style.left = (frac * 100) + "%";
  }
  function paintVol(v) {
    v = Math.max(0, Math.min(100, Number(v) || 0));
    $("vol-fill").style.width = v + "%";
    $("vol-thumb").style.left = v + "%";
    $("mute-btn").classList.toggle("is-muted", v === 0);
    $("mute-btn").setAttribute("aria-label", v === 0 ? "Unmute" : "Mute");
    $("mute-btn").setAttribute("data-rw-tip", v === 0 ? "Unmute" : "Mute");
  }

  function trackKey(item) {
    if (!item) return "";
    return item.id || ((item.title || "") + "|" + (item.artist || "") + "|" + (item.duration_ms || 0));
  }

  function nowPos() {
    if (!state.ticking) return state.tickProgress;
    return Math.min(state.tickDuration, state.tickProgress + (Date.now() - state.tickFrom));
  }

  /* ------------------------------------------------------------ lyrics */
  function lyricsVisible() {
    if (state.view !== "view-player") return false;
    if (isWide()) return state.drawerTab === "lyrics";
    return state.lyricsOpen;
  }

  function setLyricsOpen(open) {
    state.lyricsOpen = !!open;
    if (isWide()) {
      if (state.lyricsOpen) {
        if (state.drawerTab !== "lyrics") state.lyricsReturnTab = state.drawerTab || "library";
        state.drawerTab = "lyrics";
      } else if (state.drawerTab === "lyrics") {
        state.drawerTab = state.lyricsReturnTab && state.lyricsReturnTab !== "lyrics" ? state.lyricsReturnTab : "library";
      }
    } else if (state.lyricsOpen && state.drawerOpen) {
      state.drawerOpen = false;
    }
    syncModes();
    if (lyricsVisible()) loadLyrics(currentItem());
  }

  function toggleLyrics() {
    if (isWide()) setLyricsOpen(state.drawerTab !== "lyrics");
    else setLyricsOpen(!state.lyricsOpen);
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
      state.lyrics = demoLyricsFor(item);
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
      if (trackKey(currentItem() || item) !== key) return;
      state.lyrics = got || { ok: false, found: false, message: "No lyrics found" };
      renderLyrics();
      highlightLyrics(nowPos());
    });
  }

  function lyricsBodies() { return [$("lyrics-body"), $("wide-lyrics-body")].filter(Boolean); }

  function renderLyrics() {
    lyricsBodies().forEach(function (body) {
      body.innerHTML = "";
      var got = state.lyrics;
      function note(cls, text) {
        var el = document.createElement("p");
        el.className = cls;
        el.textContent = text;
        body.appendChild(el);
      }
      if (!got || got.loading) { note("lyrics-empty", "Looking up lyrics…"); return; }
      if (!got.ok && got.error && !got.found) { note("lyrics-empty", got.error); return; }
      var synced = (got.synced && got.synced.length) ? got.synced : null;
      if (got.found && synced) {
        synced.forEach(function (line, i) {
          var el = document.createElement("div");
          el.className = "lyr-line";
          el.setAttribute("data-i", String(i));
          el.textContent = line.text || "♪";
          el.addEventListener("click", function () {
            if (line.t === undefined || line.t === null) return;
            state.lyricsHoldUntil = 0;
            seekTo(Number(line.t) || 0);
          });
          body.appendChild(el);
        });
        return;
      }
      if (got.found && got.plain) { note("lyrics-plain", got.plain); return; }
      note("lyrics-empty", got.message || "No lyrics found");
    });
    state.lyricsLine = -1;
    state.lyricsCentered = false;
    state.lyricsPad = -1;
  }

  var LYRICS_HOLD_MS = 4000;

  function lyricsPanels() {
    var out = [];
    var a = $("lyrics-panel");
    if (a && !a.hidden) out.push(a);
    var b = $("wide-lyrics");
    if (b && $("pane-lyrics") && !$("pane-lyrics").hidden && !$("drawer").hidden) out.push(b);
    return out;
  }

  function syncLyricsPadding() {
    lyricsPanels().forEach(function (panel) {
      var body = panel.querySelector(".lyrics-body");
      if (!body) return;
      var pad = Math.max(0, Math.round(panel.clientHeight * 0.42));
      body.style.paddingTop = pad + "px";
      body.style.paddingBottom = pad + "px";
    });
    state.lyricsCentered = false;
  }

  function endLyricsProgScroll() {
    state.lyricsProgScroll = false;
    if (state.lyricsProgTimer) {
      clearTimeout(state.lyricsProgTimer);
      state.lyricsProgTimer = 0;
    }
  }

  function scrollLyricsLine(panel, el) {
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
    for (var n = 0; n < synced.length; n++) {
      if (Number(synced[n].t) <= pos) i = n;
      else break;
    }
    var changed = i !== state.lyricsLine;
    if (changed) {
      state.lyricsLine = i;
      state.lyricsCentered = false;
    }
    lyricsBodies().forEach(function (body) {
      var lines = body.querySelectorAll(".lyr-line");
      for (var k = 0; k < lines.length; k++) {
        var el = lines[k];
        var idx = Number(el.getAttribute("data-i"));
        el.classList.remove("is-now", "is-active", "is-past", "is-near", "is-next", "is-far");
        if (idx === i) el.classList.add("is-now", "is-active");
        else if (idx < i) el.classList.add(i - idx === 1 ? "is-near" : "is-past");
        else el.classList.add(idx - i === 1 ? "is-next" : (idx - i === 2 ? "is-near" : "is-far"));
      }
    });
    if (i < 0) return;
    if (Date.now() < (state.lyricsHoldUntil || 0)) return;
    if (state.lyricsCentered) return;
    var panels = lyricsPanels();
    if (!panels.length) return;
    syncLyricsPadding();
    panels.forEach(function (panel) {
      scrollLyricsLine(panel, panel.querySelector('.lyr-line[data-i="' + i + '"]'));
    });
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
        if (demo && state.tickDuration && pos >= state.tickDuration) {
          demoAdvance(1);
          return;
        }
        $("seek").value = state.tickDuration ? String(Math.round((pos / state.tickDuration) * 1000)) : "0";
        $("elapsed").textContent = fmt(pos);
        paintScrub(state.tickDuration ? pos / state.tickDuration : 0);
      }
    }
    if (lyricsVisible()) highlightLyrics(pos);
  }

  /* ------------------------------------------------------------ status routing */
  function routeFromStatus(st) {
    state.status = st;
    if (st && st.csrf) state.csrf = st.csrf;
    if (st && st.redirect_uri) setUri(st.redirect_uri);
    if (demo) {
      show("view-player");
      $("demo-pill-row").hidden = false;
      paintPlayer(DEMO_TRACK, DEMO_DEVICES);
      banner("");
      return;
    }
    $("demo-pill").hidden = true;
    if (st && st.signed_in) {
      state.waiting = false;
      if (state.settingsOpen && state.settingsReturn && state.settingsReturn !== "view-player") return;
      show("view-player");
      return;
    }
    if (state.waiting) {
      show("view-wait");
      return;
    }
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
      DEMO_TRACK.progress_ms = Math.round(nowPos());
      paintPlayer(DEMO_TRACK, DEMO_DEVICES);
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
      else if (player && player.error) {
        if (player.signed_in === false) banner(player.error);
        else if (state.lastPollError !== player.error) { state.lastPollError = player.error; commandFailed(player.error); }
      }
      if (player && player.ok) state.lastPollError = "";
    });
  }

  /* ------------------------------------------------------------ demo transport */
  function demoSetTrack(id, keepQueue) {
    var t = demoTrack(id);
    if (!t) return;
    DEMO_TRACK.item = t;
    DEMO_TRACK.progress_ms = 0;
    DEMO_TRACK.is_playing = true;
    if (!keepQueue) {
      var at = demoOrder.indexOf(id);
      demoQueue = [];
      for (var k = 1; k < demoOrder.length; k++) demoQueue.push(demoOrder[(at + k) % demoOrder.length]);
      demoQueue = demoQueue.slice(0, 5);
    }
    state.lyricsHoldUntil = 0;
    paintPlayer(DEMO_TRACK, DEMO_DEVICES);
    syncDemoQueue();
    if (state.drawerTab === "queue") renderQueue();
  }
  function syncDemoQueue() {
    if (!demo) return;
    state.queue = { ok: true, current: DEMO_TRACK.item, queue: demoQueue.map(demoTrack).filter(Boolean) };
  }

  function demoAdvance(dir) {
    var cur = DEMO_TRACK.item && DEMO_TRACK.item.id;
    if (dir > 0) {
      var nx = demoQueue.length ? demoQueue.shift() : demoOrder[(demoOrder.indexOf(cur) + 1) % demoOrder.length];
      demoSetTrack(nx, true);
    } else {
      if (nowPos() > 3000) { DEMO_TRACK.progress_ms = 0; paintPlayer(DEMO_TRACK, DEMO_DEVICES); return; }
      var at = demoOrder.indexOf(cur);
      demoSetTrack(demoOrder[(at - 1 + demoOrder.length) % demoOrder.length], true);
    }
  }

  function act(method, url, body) {
    if (demo) {
      if (url.indexOf("/player/play") >= 0) {
        if (body && body.demo_id) demoSetTrack(body.demo_id);
        else { DEMO_TRACK.is_playing = true; DEMO_TRACK.progress_ms = Math.round(nowPos()); paintPlayer(DEMO_TRACK, DEMO_DEVICES); }
        return Promise.resolve({ ok: true });
      }
      if (url.indexOf("/pause") >= 0) { DEMO_TRACK.progress_ms = Math.round(nowPos()); DEMO_TRACK.is_playing = false; }
      if (url.indexOf("/next") >= 0) { demoAdvance(1); return Promise.resolve({ ok: true }); }
      if (url.indexOf("/previous") >= 0) { demoAdvance(-1); return Promise.resolve({ ok: true }); }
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
      if (!got.ok && got.error) commandFailed(got.error);
      else toast("");
      return refreshPlayer().then(function () { return got; });
    });
  }

  function seekTo(ms) {
    if (guardControl("seek", "seeking")) return;
    ms = Math.max(0, Math.min(state.tickDuration || ms, Math.round(ms)));
    state.seeking = false;
    act("PUT", "/api/player/seek", { position_ms: ms });
  }

  function togglePlay() {
    if (guardControl("play", "playback control")) return;
    var on = $("play").classList.contains("is-playing");
    act("POST", on ? "/api/player/pause" : "/api/player/play", {});
  }

  function setVolume(pct) {
    if (guardControl("volume", "volume")) return;
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    $("volume").value = String(pct);
    $("volume-val").textContent = String(pct);
    paintVol(pct);
    state.volumeLock = true;
    act("PUT", "/api/player/volume", { percent: pct }).then(function () { state.volumeLock = false; });
  }

  function refreshQueueSoon(delay) {
    setTimeout(loadQueue, delay || 0);
  }

  function playTrack(track, contextUri) {
    if (!track) return;
    if (controlBlocked("play") && deviceRestricted()) { toast(restrictedWhy("playback control"), "error"); return; }
    if (demo) {
      act("POST", "/api/player/play", { demo_id: track.id });
      refreshQueueSoon(0);
      return;
    }
    var body = { uri: track.uri };
    if (contextUri) body.context_uri = contextUri;
    act("POST", "/api/player/play", body).then(function () { refreshQueueSoon(700); });
  }

  /* Play a NEXT UP row: start it and pop it (and anything ahead of it) out of NEXT UP. */
  function playQueued(track, index) {
    if (!track) return;
    if (demo) {
      demoQueue.splice(0, index + 1);
      demoSetTrack(track.id, true);
      syncDemoQueue();
      renderQueue();
      return;
    }
    var before = ((state.queue && state.queue.queue) || []).slice(0, index + 1).map(trackKey);
    act("POST", "/api/player/play", { uri: track.uri }).then(function () {
      setTimeout(function () {
        loadQueue().then(function () {
          var rows = (state.queue && state.queue.queue) || [];
          var still = before.length && rows.length >= before.length && before.every(function (k, i) { return trackKey(rows[i]) === k; });
          if (still) {
            state.queue.queue = rows.slice(index + 1);
            renderQueue();
          }
        });
      }, 700);
    });
  }

  function addToQueue(track) {
    if (!track) return;
    if (deviceRestricted()) { toast(restrictedWhy("queue changes"), "error"); return; }
    if (demo) {
      demoQueue.push(track.id);
      syncDemoQueue();
      toast("Added to queue · " + track.title);
      renderQueue();
      return;
    }
    json("POST", "/api/player/queue", { uri: track.uri }).then(function (got) {
      if (got && got.ok) {
        toast("Added to queue · " + track.title);
        /* Show it immediately (optimistic), then reconcile with Spotify. */
        if (state.queue && state.queue.ok) {
          state.queue.queue = (state.queue.queue || []).concat([track]);
          renderQueue();
        }
        setTimeout(loadQueue, 600);
      } else {
        commandFailed((got && got.error) || "Could not add that to the queue.");
      }
    });
  }

  /* ------------------------------------------------------------ sign-in / settings */
  function startLogin() {
    if (demo) {
      toast("Preview only — nothing to sign in to.");
      return Promise.resolve();
    }
    var go = function () {
      state.waiting = true;
      closeSettings();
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

  function signedIn() {
    if (demo) return false;
    return !!(state.status && state.status.signed_in);
  }

  function syncSettingsButtons() {
    ["settings-btn", "settings-btn-mini", "settings-btn-wide"].forEach(function (id) {
      var b = $(id);
      if (!b) return;
      b.setAttribute("aria-pressed", state.settingsOpen ? "true" : "false");
      b.classList.toggle("is-active", state.settingsOpen);
    });
  }

  function placeSettings() {
    var pop = $("view-settings");
    var anchor = null;
    if (state.view === "view-player") {
      if (isWide()) anchor = $("settings-btn-wide");
      else if (state.drawerOpen) anchor = $("settings-btn");
      else if (state.lyricsOpen) anchor = $("settings-btn-mini");
      else anchor = $("settings-btn");
    }
    pop.style.top = "";
    pop.style.right = "";
    pop.style.left = "";
    if (anchor && anchor.offsetParent !== null) {
      var r = anchor.getBoundingClientRect();
      pop.style.top = Math.round(r.bottom + 8) + "px";
      var right = Math.max(10, Math.round(window.innerWidth - r.right));
      pop.style.right = right + "px";
    } else {
      pop.style.top = (($("app").querySelector("[data-rw-standalone-header]").offsetHeight || 0) + 10) + "px";
      pop.style.right = "12px";
    }
    // keep inside viewport vertically
    var pr = pop.getBoundingClientRect();
    if (pr.bottom > window.innerHeight - 8) {
      pop.style.top = Math.max(8, window.innerHeight - pr.height - 8) + "px";
    }
  }

  function openSettings() {
    hideTip();
    closeCtx();
    closeDevicePop();
    if (!state.settingsOpen) state.settingsReturn = state.view;
    state.settingsOpen = true;
    var pop = $("view-settings");
    pop.hidden = false;
    syncSettingsButtons();
    var out = $("logout");
    out.hidden = !signedIn();
    $("settings-signin").hidden = signedIn();
    $("settings-demo-note").hidden = !demo;
    placeSettings();
    if (demo) {
      $("settings-id").value = "";
      $("settings-id").placeholder = "Hidden in preview";
      $("settings-id").disabled = true;
      return;
    }
    $("settings-id").disabled = false;
    json("GET", "/api/config").then(function (got) {
      if (got.redirect_uri) setUri(got.redirect_uri);
      $("settings-id").value = got.client_id || "";
    });
  }

  function closeSettings() {
    if (!state.settingsOpen) return;
    state.settingsOpen = false;
    $("view-settings").hidden = true;
    syncSettingsButtons();
  }

  function toggleSettings() {
    if (state.settingsOpen) closeSettings();
    else openSettings();
  }

  function saveId(input, after) {
    var cid = (input.value || "").trim();
    if (demo) {
      toast("Preview only — the Client ID was not saved.");
      return;
    }
    json("POST", "/api/config", { client_id: cid }).then(function (got) {
      if (!got.ok) {
        banner(got.error || "Could not save that id.");
        return;
      }
      if (got.redirect_uri) setUri(got.redirect_uri);
      banner("");
      toast("Client ID saved.");
      closeSettings();
      refreshStatus().then(function () { if (after) after(); });
    });
  }

  /* ------------------------------------------------------------ drawer */
  /* Compact drawer starts right below the player's top header row (util row). */
  function placeDrawer() {
    var drawer = $("drawer");
    if (isWide() || !state.drawerOpen) { drawer.style.top = ""; return; }
    var header = $("util-row");
    if (!header || header.offsetParent === null) { drawer.style.top = ""; return; }
    var spot = $("view-player").getBoundingClientRect();
    var hr = header.getBoundingClientRect();
    drawer.style.top = Math.max(0, Math.round(hr.bottom - spot.top + 6)) + "px";
  }

  function syncModes() {
    var wide = isWide();
    state.wide = wide;
    var spot = $("view-player");
    var drawer = $("drawer");
    spot.classList.toggle("is-wide", wide);
    if (wide) {
      drawer.hidden = false;
      drawer.style.top = "";
      spot.classList.remove("is-drawer");
      spot.classList.remove("is-lyrics");
      /* Wide: lyrics live ONLY in the right-pane Lyrics tab. The left-pane lyrics
         stage and compact mini header are always hidden here, on every tab. */
      $("mini-header").hidden = true;
      $("lyrics-panel").hidden = true;
    } else {
      drawer.hidden = !state.drawerOpen;
      spot.classList.toggle("is-drawer", state.drawerOpen);
      placeDrawer();
      var lyr = state.lyricsOpen && !state.drawerOpen;
      spot.classList.toggle("is-lyrics", lyr);
      $("mini-header").hidden = !lyr;
      $("lyrics-panel").hidden = !lyr;
    }
    var libOn = wide ? state.drawerTab !== "lyrics" : state.drawerOpen;
    ["library-btn", "library-btn-mini"].forEach(function (id) {
      $(id).setAttribute("aria-pressed", libOn && (!wide || true) ? "true" : "false");
      if (wide) $(id).setAttribute("aria-pressed", "false");
    });
    var lyrOn = wide ? state.drawerTab === "lyrics" : state.lyricsOpen;
    $("lyrics-btn").setAttribute("aria-pressed", lyrOn ? "true" : "false");
    $("lyrics-btn").classList.toggle("is-active", lyrOn);

    ["library", "lyrics", "queue"].forEach(function (t) {
      var tab = $("tab-" + t);
      var on = state.drawerTab === t;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
      $("pane-" + t).hidden = !on;
    });
    var dev = activeDevice();
    $("dev-pill").hidden = !(dev && wide);
    syncSettingsButtons();
  }

  function setDrawerTab(tab) {
    if (tab === "lyrics" && state.drawerTab !== "lyrics") state.lyricsReturnTab = state.drawerTab || "library";
    state.drawerTab = tab;
    if (!isWide()) {
      if (tab === "lyrics") { state.drawerOpen = false; state.lyricsOpen = true; }
      else { state.lyricsOpen = false; }
    } else {
      state.lyricsOpen = tab === "lyrics";
    }
    syncModes();
    if (tab === "library") renderLibrary();
    if (tab === "queue") loadQueue();
    if (lyricsVisible()) { loadLyrics(currentItem()); state.lyricsCentered = false; }
  }

  function openDrawer(tab, focusSearch) {
    state.drawerOpen = true;
    if (tab) state.drawerTab = tab;
    if (state.drawerTab === "lyrics" && !isWide()) state.drawerTab = "library";
    if (!isWide()) state.lyricsOpen = false;
    closeSettings();
    syncModes();
    if (state.drawerTab === "library") renderLibrary();
    if (state.drawerTab === "queue") loadQueue();
    if (focusSearch && state.drawerTab === "library") setTimeout(function () { $("search-input").focus(); }, 30);
  }

  function closeDrawer() {
    if (isWide()) {
      if (state.drawerTab !== "library") setDrawerTab("library");
      return;
    }
    state.drawerOpen = false;
    syncModes();
  }

  function closeDrawerHard() {
    state.drawerOpen = false;
    $("drawer").hidden = true;
  }

  function toggleDrawer() {
    if (isWide()) {
      if (state.drawerTab === "library") {
        $("search-input").focus();
      } else {
        setDrawerTab("library");
        setTimeout(function () { $("search-input").focus(); }, 30);
      }
      return;
    }
    if (state.drawerOpen) closeDrawer();
    else openDrawer(state.drawerTab === "lyrics" ? "library" : state.drawerTab, true);
  }

  function focusSearch() {
    if (isWide()) {
      if (state.drawerTab !== "library") setDrawerTab("library");
    } else if (!state.drawerOpen || state.drawerTab !== "library") {
      openDrawer("library", false);
    }
    setTimeout(function () { $("search-input").focus(); $("search-input").select(); }, 30);
  }

  /* ------------------------------------------------------------ library data */
  function thumbStyle(t) {
    return t && t.art ? t.art : "";
  }

  function trackRow(t, opts) {
    opts = opts || {};
    var row = document.createElement("div");
    row.className = "tr-row";
    row.setAttribute("role", "listitem");
    row._track = t;
    var cur = currentItem();
    var same = !!(cur && ((cur.id && cur.id === t.id) || (!cur.id && cur.title === t.title)));
    /* A NEXT UP entry is never "currently playing", even when it is the same song. */
    var playing = same && !opts.queueNext;
    if (opts.queueNow) playing = true;
    if (opts.queueNext || opts.queueNow) row.classList.add("is-queue-row");
    if (playing) {
      row.classList.add("is-playing");
      if (!(state.player && state.player.is_playing)) row.classList.add("is-paused");
    }
    if (opts.queueNext) {
      var pos = document.createElement("span");
      pos.className = "tr-pos";
      pos.textContent = String(opts.position || "");
      row.appendChild(pos);
    }
    var thumb = document.createElement("div");
    thumb.className = "tr-thumb";
    var src = thumbStyle(t);
    if (src) {
      var im = document.createElement("img");
      im.src = src;
      im.alt = "";
      thumb.appendChild(im);
    }
    if (playing) {
      var eq = document.createElement("div");
      eq.className = "tr-eq";
      eq.innerHTML = "<i></i><i></i><i></i>";
      thumb.appendChild(eq);
    } else {
      var hov = document.createElement("div");
      hov.className = "tr-play-hint";
      hov.innerHTML = icon("play");
      thumb.appendChild(hov);
    }
    var meta = document.createElement("div");
    meta.className = "tr-meta";
    var ti = document.createElement("div");
    ti.className = "tr-title";
    ti.textContent = t.title || "";
    var ar = document.createElement("div");
    ar.className = "tr-artist";
    ar.textContent = t.artist || "";
    meta.appendChild(ti);
    meta.appendChild(ar);
    var dur = document.createElement("span");
    dur.className = "tr-dur";
    dur.textContent = t.duration_ms ? fmt(t.duration_ms) : "";
    var actions = document.createElement("div");
    actions.className = "tr-actions";
    var play = function () {
      if (opts.queueNext) playQueued(t, (opts.position || 1) - 1);
      else if (opts.queueNow) { if (!playing || !(state.player && state.player.is_playing)) togglePlay(); }
      else playTrack(t, opts.context);
    };
    if (!opts.queueNow) {
      /* Subtle, always-visible queue action (Rosewood shared SVG icon). Queue rows
         themselves never offer "Add to queue" again. */
      if (!opts.queueNext) {
        var qb = document.createElement("button");
        qb.type = "button";
        qb.className = "mini-ic-btn tr-queue-btn";
        qb.setAttribute("aria-label", "Add " + t.title + " to queue");
        qb.setAttribute("data-rw-tip", "Add to queue");
        qb.innerHTML = icon("queue-add");
        qb.addEventListener("click", function (e) { e.stopPropagation(); addToQueue(t); });
        actions.appendChild(qb);
      } else {
        var pb = document.createElement("button");
        pb.type = "button";
        pb.className = "mini-ic-btn tr-queue-btn";
        pb.setAttribute("aria-label", "Play " + t.title + " now");
        pb.setAttribute("data-rw-tip", "Play now");
        pb.innerHTML = icon("play");
        pb.addEventListener("click", function (e) { e.stopPropagation(); play(); });
        actions.appendChild(pb);
      }
    }
    row.appendChild(thumb);
    row.appendChild(meta);
    row.appendChild(dur);
    row.appendChild(actions);
    row.classList.add("is-clickable");
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-label", (opts.queueNow ? "" : "Play ") + (t.title || ""));
    row.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("button")) return;
      play();
    });
    row.addEventListener("keydown", function (e) {
      if (e.target !== row) return;
      if (e.key === "Enter") { e.preventDefault(); play(); }
    });
    return row;
  }

  function playlistRow(p) {
    var row = document.createElement("div");
    row.className = "tr-row is-playlist";
    row.setAttribute("role", "listitem");
    var thumb = document.createElement("div");
    thumb.className = "tr-thumb pl-glyph";
    if (p.art) {
      var im = document.createElement("img");
      im.src = p.art;
      im.alt = "";
      thumb.appendChild(im);
    } else {
      thumb.innerHTML = icon("library");
    }
    var meta = document.createElement("div");
    meta.className = "tr-meta";
    meta.innerHTML = '<div class="tr-title"></div><div class="tr-artist"></div>';
    meta.querySelector(".tr-title").textContent = p.name;
    meta.querySelector(".tr-artist").textContent = p.owner ? ("Playlist · " + p.owner) : "Playlist";
    row.appendChild(thumb);
    row.appendChild(meta);
    row.addEventListener("click", function () { openPlaylistView(p); });
    return row;
  }

  function refreshPlayingRows() {
    var cur = currentItem();
    var rows = document.querySelectorAll(".tr-row");
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var t = row._track;
      if (!t) continue;
      if (row.classList.contains("is-queue-row")) continue;
      var playing = cur && ((cur.id && cur.id === t.id) || (!cur.id && cur.title === t.title));
      var was = row.classList.contains("is-playing");
      if (!!playing !== was) {
        // re-render the owning list lazily
        row.classList.toggle("is-playing", !!playing);
      }
      row.classList.toggle("is-paused", !!playing && !(state.player && state.player.is_playing));
    }
  }

  function note(el, text, action) {
    el.innerHTML = "";
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    el.appendChild(document.createTextNode(text));
    if (action) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "text-btn";
      b.textContent = action.label;
      b.addEventListener("click", action.run);
      el.appendChild(b);
    }
  }

  function loadPlaylists() {
    if (demo) {
      state.playlists = DEMO_PLAYLISTS.map(function (p) { return { id: p.id, name: p.name, liked: p.liked, total: p.tracks.length }; });
      return Promise.resolve(state.playlists);
    }
    return json("GET", "/api/library/playlists").then(function (got) {
      if (got && got.ok) {
        var list = [{ id: "liked", name: "Liked Songs", liked: true, total: got.liked_total }];
        (got.playlists || []).forEach(function (p) { list.push(p); });
        state.playlists = list;
        state.libraryError = null;
      } else {
        state.playlists = [{ id: "liked", name: "Liked Songs", liked: true }];
        state.libraryError = got || { error: "Could not load playlists." };
      }
      return state.playlists;
    });
  }

  function loadList(key) {
    if (state.listCache[key]) return Promise.resolve(state.listCache[key]);
    if (demo) {
      var p = DEMO_PLAYLISTS.filter(function (x) { return x.id === key; })[0];
      var rows = p ? p.tracks.map(demoTrack) : [];
      state.listCache[key] = { ok: true, tracks: rows };
      return Promise.resolve(state.listCache[key]);
    }
    var url = key === "liked" ? "/api/library/liked" : "/api/library/playlist/" + encodeURIComponent(key);
    return json("GET", url).then(function (got) {
      if (got && got.ok) state.listCache[key] = got;
      return got;
    });
  }

  function playlistCountText(p, n) {
    if (n === null || n === undefined || n === "") return "";
    n = Number(n);
    if (!isFinite(n)) return "";
    return n + (n === 1 ? " song" : " songs");
  }

  function playlistArtFor(p) {
    if (p.art) return p.art;
    if (demo) {
      var d = DEMO_PLAYLISTS.filter(function (x) { return x.id === p.id; })[0];
      if (d && d.tracks && d.tracks.length) { var t = demoTrack(d.tracks[0]); if (t && !p.liked) return t.art; }
    }
    return "";
  }

  function playlistCard(p) {
    var row = document.createElement("div");
    row.className = "pl-card" + (p.liked ? " is-liked" : "");
    row.setAttribute("role", "listitem");
    row.setAttribute("tabindex", "0");
    var cover = document.createElement("div");
    cover.className = "pl-card-cover";
    var art = playlistArtFor(p);
    if (p.liked) cover.innerHTML = icon("heart");
    else if (art) { var im = document.createElement("img"); im.src = art; im.alt = ""; cover.appendChild(im); }
    else cover.innerHTML = icon("library");
    var meta = document.createElement("div");
    meta.className = "pl-card-meta";
    var nm = document.createElement("div");
    nm.className = "pl-card-name";
    nm.textContent = p.name;
    var sub = document.createElement("div");
    sub.className = "pl-card-sub";
    var total = p.liked ? p.total : (p.total !== undefined ? p.total : (demo ? ((DEMO_PLAYLISTS.filter(function (x) { return x.id === p.id; })[0] || {}).tracks || []).length : undefined));
    var bits = [];
    var c = playlistCountText(p, total);
    if (c) bits.push(c);
    bits.push(p.liked ? "Pinned" : (p.owner ? "Playlist · " + p.owner : "Playlist"));
    sub.textContent = bits.join(" · ");
    meta.appendChild(nm);
    meta.appendChild(sub);
    var go = document.createElement("span");
    go.className = "pl-card-go";
    go.innerHTML = icon("back");
    row.appendChild(cover);
    row.appendChild(meta);
    row.appendChild(go);
    var open = function () { openPlaylistView(p); };
    row.addEventListener("click", open);
    row.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    return row;
  }

  function sortedPlaylists() {
    var list = (state.playlists || []).slice();
    list.sort(function (a, b) { return (b.liked ? 1 : 0) - (a.liked ? 1 : 0); });
    return list;
  }

  function renderPlaylistBrowser() {
    var list = $("track-list");
    list.innerHTML = "";
    list.classList.add("is-browser");
    sortedPlaylists().forEach(function (p) { list.appendChild(playlistCard(p)); });
    var n = (state.playlists || []).filter(function (p) { return !p.liked; }).length;
    $("pl-browser-count").textContent = n ? (n + (n === 1 ? " playlist" : " playlists")) : "";
  }

  function paintDetailHeader(p) {
    var cover = $("pl-cover");
    cover.innerHTML = "";
    cover.classList.toggle("is-liked", !!p.liked);
    var art = playlistArtFor(p);
    if (p.liked) cover.innerHTML = icon("heart");
    else if (art) { var im = document.createElement("img"); im.src = art; im.alt = ""; cover.appendChild(im); }
    else cover.innerHTML = icon("library");
    $("list-title").textContent = p.name;
    $("pl-kicker").textContent = p.liked ? "Liked Songs" : (p.owner ? "Playlist · " + p.owner : "Playlist");
    var total = p.total;
    if ((total === undefined || total === null) && demo) {
      var d = DEMO_PLAYLISTS.filter(function (x) { return x.id === p.id; })[0];
      if (d) total = d.tracks.length;
    }
    $("pl-count").textContent = playlistCountText(p, total);
    $("pl-count").hidden = total === undefined || total === null;
  }

  function fillTracks(list, tracks, context) {
    list.innerHTML = "";
    (tracks || []).forEach(function (t) { list.appendChild(trackRow(t, { context: context })); });
  }

  function libraryProblem(got) {
    if (!got) return null;
    if (got.needs_reauth) return { text: got.error, action: { label: "Sign in again", run: startLogin } };
    if (got.signed_in === false) return { text: "Sign in with Spotify to see your playlists." };
    if (!got.ok) return { text: got.error || "Could not load that." };
    return null;
  }

  function renderLibrary() {
    var list = $("track-list");
    var head = $("list-head");
    var noteEl = $("list-note");
    var label = $("pl-browser-label");
    note(noteEl, "");
    list.classList.remove("is-browser");
    var q = state.searchQuery.trim();
    $("search-clear").hidden = !q;
    $("search-kbd").hidden = !!q;
    var ready = state.playlists ? Promise.resolve(state.playlists) : loadPlaylists();
    ready.then(function () {
      if (q) {
        head.hidden = true;
        label.hidden = true;
        return runSearch(q);
      }
      if (state.openPlaylist) {
        head.hidden = false;
        label.hidden = true;
        paintDetailHeader(state.openPlaylist);
        return loadList(state.openPlaylist.id).then(function (got) {
          if (state.openPlaylist === null || state.searchQuery.trim()) return;
          var prob = libraryProblem(got);
          if (prob) { list.innerHTML = ""; note(noteEl, prob.text, prob.action); return; }
          fillTracks(list, got.tracks, state.openPlaylist.uri);
          if ((got.total !== undefined && got.total !== null) && !$("pl-count").textContent) {
            $("pl-count").textContent = playlistCountText(state.openPlaylist, got.total);
            $("pl-count").hidden = false;
          }
          if (!got.tracks || !got.tracks.length) note(noteEl, state.openPlaylist.liked ? "No Liked Songs yet." : "This playlist is empty.");
        });
      }
      head.hidden = true;
      var prob0 = libraryProblem(state.libraryError);
      label.hidden = false;
      renderPlaylistBrowser();
      if (prob0) note(noteEl, prob0.text, prob0.action);
    });
  }

  function openPlaylistView(p) {
    state.openPlaylist = p;
    state.chip = p.id;
    if (state.searchQuery) clearSearch(false);
    renderLibrary();
    $("track-list").scrollTop = 0;
  }

  function playPlaylist(p, shuffle) {
    if (!p) return;
    if (deviceRestricted()) { toast(restrictedWhy("playback control"), "error"); return; }
    if (demo) {
      var d = DEMO_PLAYLISTS.filter(function (x) { return x.id === p.id; })[0];
      var ids = d ? d.tracks.slice() : [];
      if (!ids.length) return;
      if (shuffle) ids.sort(function () { return Math.random() - 0.5; });
      demoSetTrack(ids[0], false);
      demoQueue = ids.slice(1).concat(demoQueue.filter(function (id) { return ids.indexOf(id) < 0; })).slice(0, 8);
      syncDemoQueue();
      toast((shuffle ? "Shuffling · " : "Playing · ") + p.name);
      return;
    }
    var start = function () {
      var body = p.liked ? { liked: true, shuffle: !!shuffle } : { context_uri: p.uri };
      if (!p.liked && !p.uri) { toast("This playlist cannot be played from here.", "error"); return; }
      act("POST", "/api/player/play", body).then(function (got) {
        if (!got || got.ok !== false) toast((shuffle ? "Shuffling · " : "Playing · ") + p.name);
        refreshQueueSoon(700);
      });
    };
    json("PUT", "/api/player/shuffle", { state: !!shuffle }).then(start, start);
  }

  function runSearch(q) {
    var list = $("track-list");
    var noteEl = $("list-note");
    if (demo) {
      var ql = q.toLowerCase();
      var tracks = DEMO_TRACKS.filter(function (t) {
        return (t.title + " " + t.artist + " " + t.album).toLowerCase().indexOf(ql) >= 0;
      });
      var pls = DEMO_PLAYLISTS.filter(function (p) { return !p.liked && p.name.toLowerCase().indexOf(ql) >= 0; });
      list.innerHTML = "";
      pls.forEach(function (p) { list.appendChild(playlistRow(p)); });
      tracks.forEach(function (t) { list.appendChild(trackRow(t)); });
      if (!tracks.length && !pls.length) note(noteEl, "Nothing in the preview matches “" + q + "”.");
      return Promise.resolve();
    }
    return json("GET", "/api/library/search?q=" + encodeURIComponent(q)).then(function (got) {
      if (state.searchQuery.trim() !== q) return;
      var prob = libraryProblem(got);
      list.innerHTML = "";
      if (prob) { note(noteEl, prob.text, prob.action); return; }
      (got.playlists || []).forEach(function (p) { list.appendChild(playlistRow(p)); });
      (got.tracks || []).forEach(function (t) { list.appendChild(trackRow(t)); });
      if (!(got.playlists || []).length && !(got.tracks || []).length) note(noteEl, "No results for “" + q + "”.");
    });
  }

  function clearSearch(rerender) {
    state.searchQuery = "";
    $("search-input").value = "";
    if (rerender !== false) renderLibrary();
  }

  function loadQueue() {
    if (demo) {
      syncDemoQueue();
      renderQueue();
      return Promise.resolve();
    }
    return json("GET", "/api/library/queue").then(function (got) {
      state.queue = got;
      renderQueue();
    });
  }

  function renderQueue() {
    var now = $("queue-now");
    var list = $("queue-list");
    var noteEl = $("queue-note");
    note(noteEl, "");
    var q = state.queue;
    now.innerHTML = "";
    list.innerHTML = "";
    var prob = libraryProblem(q);
    if (prob) { note(noteEl, prob.text, prob.action); return; }
    var cur = (q && q.current) || currentItem();
    if (cur) now.appendChild(trackRow(cur, { queueNow: true }));
    var rows = (q && q.queue) || [];
    rows.forEach(function (t, i) { list.appendChild(trackRow(t, { queueNext: true, position: i + 1 })); });
    if (!rows.length) note(noteEl, cur ? "Nothing else is queued." : "Nothing is playing.");
  }

  /* ------------------------------------------------------------ device popover */
  function deviceIcon(d) {
    var t = String((d && d.type) || "").toLowerCase();
    if (t.indexOf("phone") >= 0 || t.indexOf("smartphone") >= 0) return "phone";
    if (t.indexOf("computer") >= 0) return "computer";
    return "speaker";
  }

  function renderDevicePop() {
    var pop = $("device-pop");
    pop.innerHTML = "";
    var label = document.createElement("div");
    label.className = "pop-label";
    label.textContent = "Switch device";
    pop.appendChild(label);
    var list = state.devices || [];
    if (!list.length) {
      var e = document.createElement("div");
      e.className = "pop-empty";
      e.textContent = "No Spotify devices are online. Open Spotify on a phone or this computer.";
      pop.appendChild(e);
      return;
    }
    var cur = activeDevice();
    list.forEach(function (d) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "menuitemradio");
      var active = !!(d.is_active || (cur && cur.id === d.id));
      b.setAttribute("aria-checked", active ? "true" : "false");
      if (active) b.classList.add("is-active");
      b.innerHTML = icon(deviceIcon(d)) + '<span class="dev-name"></span>' + (d.is_restricted ? '<span class="dev-restricted">restricted</span>' : "") + (active ? '<span class="chk">' + icon("check") + "</span>" : "");
      b.querySelector(".dev-name").textContent = d.name;
      if (d.is_restricted) b.setAttribute("data-rw-tip", d.name + " blocks remote control from the Spotify Web API");
      b.addEventListener("click", function () {
        closeDevicePop();
        if (!d.id) return;
        act("PUT", "/api/player/device", { device_id: d.id, play: true });
      });
      pop.appendChild(b);
    });
  }

  function placePop(pop, anchor, prefer) {
    var r = anchor.getBoundingClientRect();
    pop.style.visibility = "hidden";
    pop.hidden = false;
    var pw = pop.offsetWidth;
    var ph = pop.offsetHeight;
    var left, top;
    if (prefer === "below") {
      top = r.bottom + 8;
      left = r.right - pw;
    } else {
      top = r.top - ph - 10;
      left = r.right - pw + 2;
      if (top < 6) top = r.bottom + 8;
    }
    left = Math.max(6, Math.min(left, window.innerWidth - pw - 6));
    top = Math.max(6, Math.min(top, window.innerHeight - ph - 6));
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
    pop.style.visibility = "";
  }

  function openDevicePop(anchor) {
    hideTip();
    closeCtx();
    closeSettings();
    state.devicePopOpen = true;
    state.deviceAnchor = anchor;
    renderDevicePop();
    placePop($("device-pop"), anchor, anchor.id === "dev-pill" ? "below" : "above");
    anchor.setAttribute("aria-expanded", "true");
    if (!demo) {
      json("GET", "/api/devices").then(function (got) {
        if (got && got.devices) state.devices = got.devices;
        if (state.devicePopOpen) { renderDevicePop(); placePop($("device-pop"), anchor, anchor.id === "dev-pill" ? "below" : "above"); }
      });
    }
  }

  function closeDevicePop() {
    if (!state.devicePopOpen) return;
    state.devicePopOpen = false;
    $("device-pop").hidden = true;
    ["speaker-btn", "dev-pill"].forEach(function (id) { $(id).setAttribute("aria-expanded", "false"); });
  }

  function toggleDevicePop(anchor) {
    if (state.devicePopOpen && state.deviceAnchor === anchor) closeDevicePop();
    else { closeDevicePop(); openDevicePop(anchor); }
  }

  /* ------------------------------------------------------------ context menu */
  function ctxButton(ic, label, kbd, run, extra) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ctx-item" + (extra ? " " + extra : "");
    b.setAttribute("role", "menuitem");
    b.innerHTML = '<span class="ctx-ic">' + icon(ic) + '</span><span class="ctx-lbl"></span>' +
      (kbd ? '<span class="ctx-kbd"></span>' : "");
    b.querySelector(".ctx-lbl").textContent = label;
    if (kbd) b.querySelector(".ctx-kbd").textContent = kbd;
    b.addEventListener("click", function (e) { e.stopPropagation(); run(b); });
    return b;
  }

  function closeCtx() {
    var m = $("ctx");
    if (m.hidden) return;
    m.hidden = true;
    m.innerHTML = "";
    var sel = document.querySelector(".tr-row.is-ctx");
    if (sel) sel.classList.remove("is-ctx");
    state.ctxRow = null;
  }

  function openCtx(x, y, rowTrack, contextUri) {
    hideTip();
    closeDevicePop();
    closeSettings();
    var m = $("ctx");
    m.innerHTML = "";
    var target = rowTrack || currentItem();
    var items = [];
    if (target) {
      items.push(ctxButton("copy", "Copy track & artist", "", function () {
        closeCtx();
        copyText((target.title || "") + (target.artist ? " — " + target.artist : ""), "Copied track & artist.");
      }));
    }
    if (rowTrack) {
      items.push(ctxButton("play", "Play", "", function () { closeCtx(); playTrack(rowTrack, contextUri); }));
    } else {
      items.push(ctxButton("lyrics", state.lyricsOpen || (isWide() && state.drawerTab === "lyrics") ? "Hide lyrics" : "Toggle lyrics", "L", function () {
        closeCtx();
        toggleLyrics();
      }));
    }
    var devItem = ctxButton("speaker", "Switch device", "", function (b) {
      var sub = m.querySelector(".ctx-dev");
      if (sub) { sub.remove(); b.classList.remove("is-focus"); return; }
      b.classList.add("is-focus");
      sub = document.createElement("div");
      sub.className = "ctx-dev";
      var list = state.devices || [];
      if (!list.length) {
        var e = document.createElement("div");
        e.className = "ctx-empty";
        e.textContent = "No Spotify devices are online.";
        sub.appendChild(e);
      }
      var cur = activeDevice();
      list.forEach(function (d) {
        var active = !!(d.is_active || (cur && cur.id === d.id));
        var db = ctxButton(deviceIcon(d), d.name, active ? "✓" : "", function () {
          closeCtx();
          act("PUT", "/api/player/device", { device_id: d.id, play: true });
        });
        if (active) db.classList.add("is-focus");
        sub.appendChild(db);
      });
      m.insertBefore(sub, b.nextSibling);
      keepInView(m, x, y);
    });
    devItem.querySelector(".ctx-kbd") || devItem.insertAdjacentHTML("beforeend", '<span class="ctx-sub">›</span>');
    items.push(devItem);
    if (!rowTrack) {
      items.push(ctxButton("library", "Open Playlists / Search", "P", function () {
        closeCtx();
        if (!isWide() && state.drawerOpen) closeDrawer();
        else openDrawer("library", false);
        if (isWide() && state.drawerTab !== "library") setDrawerTab("library");
      }));
    }
    var queueTarget = rowTrack || currentItem();
    if (queueTarget) {
      var sep = document.createElement("div");
      sep.className = "ctx-sep";
      sep.setAttribute("role", "separator");
      items.push(sep);
      items.push(ctxButton("queue-add", "Add to queue", "", function () {
        closeCtx();
        addToQueue(queueTarget);
      }));
    }
    // never leave a leading separator
    while (items.length && items[0].classList.contains("ctx-sep")) items.shift();
    items.forEach(function (it) { m.appendChild(it); });
    if (!items.length) return;
    m.hidden = false;
    keepInView(m, x, y);
    if (rowTrack && state.ctxRow) state.ctxRow.classList.add("is-ctx");
  }

  function keepInView(m, x, y) {
    var w = m.offsetWidth, h = m.offsetHeight;
    var left = Math.min(x, window.innerWidth - w - 6);
    var top = Math.min(y, window.innerHeight - h - 6);
    m.style.left = Math.max(6, left) + "px";
    m.style.top = Math.max(6, top) + "px";
  }

  /* ------------------------------------------------------------ tooltips */
  var tipEl = $("rw-tip");
  var tipFor = null;
  var tipTimer = 0;

  function hideTip() {
    if (tipTimer) { clearTimeout(tipTimer); tipTimer = 0; }
    tipFor = null;
    tipEl.classList.remove("is-on");
    tipEl.hidden = true;
  }

  function showTip(node) {
    var text = node.getAttribute("data-rw-tip");
    if (!text) return;
    if (!$("ctx").hidden || state.devicePopOpen || state.settingsOpen) return;
    tipEl.innerHTML = "";
    if (text.indexOf("● ") === 0) {
      var dot = document.createElement("span");
      dot.className = "tt-dot";
      tipEl.appendChild(dot);
      text = text.slice(2);
    }
    tipEl.appendChild(document.createTextNode(text));
    tipEl.hidden = false;
    var r = node.getBoundingClientRect();
    var tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
    var left = r.left + r.width / 2 - tw / 2;
    var top = r.top - th - 8;
    if (top < 4) top = r.bottom + 8;
    left = Math.max(4, Math.min(left, window.innerWidth - tw - 4));
    tipEl.style.left = Math.round(left) + "px";
    tipEl.style.top = Math.round(top) + "px";
    tipEl.classList.add("is-on");
  }

  function tipTarget(ev) {
    return ev.target && ev.target.closest && ev.target.closest("[data-rw-tip]");
  }

  document.addEventListener("mouseover", function (ev) {
    var n = tipTarget(ev);
    if (!n || n === tipFor) return;
    hideTip();
    tipFor = n;
    tipTimer = setTimeout(function () { if (tipFor === n) showTip(n); }, 380);
  });
  document.addEventListener("mouseout", function (ev) {
    var n = tipTarget(ev);
    if (n && n === tipFor && !(ev.relatedTarget && n.contains(ev.relatedTarget))) hideTip();
  });
  document.addEventListener("focusin", function (ev) {
    var n = tipTarget(ev);
    if (n && n.matches && n.matches(":focus-visible")) { hideTip(); tipFor = n; showTip(n); }
  });
  document.addEventListener("focusout", hideTip);
  document.addEventListener("pointerdown", hideTip, true);
  window.addEventListener("scroll", hideTip, true);
  window.addEventListener("blur", hideTip);

  /* ------------------------------------------------------------ events */
  $("signin-btn").addEventListener("click", startLogin);
  $("settings-signin").addEventListener("click", startLogin);
  $("wait-retry").addEventListener("click", startLogin);
  ["settings-btn", "settings-btn-mini", "settings-btn-wide"].forEach(function (id) {
    $(id).addEventListener("click", function (e) { e.stopPropagation(); toggleSettings(); });
  });
  $("copy-uri").addEventListener("click", copyUri);
  $("copy-uri-2").addEventListener("click", copyUri);
  $("change-id").addEventListener("click", openSettings);
  $("back-player").addEventListener("click", function () { closeSettings(); });
  $("setup-form").addEventListener("submit", function (e) {
    e.preventDefault();
    saveId($("client-id"), function () {});
  });
  $("settings-form").addEventListener("submit", function (e) {
    e.preventDefault();
    saveId($("settings-id"));
  });
  $("logout").addEventListener("click", function () {
    if (demo) { toast("Preview only — nothing to sign out of."); return; }
    json("POST", "/api/logout", {}).then(function () {
      closeSettings();
      state.playlists = null;
      state.listCache = {};
      toast("Signed out.");
      refreshStatus();
    });
  });
  $("play").addEventListener("click", togglePlay);
  function skipTrack(dir) {
    if (dir > 0 ? guardControl("next", "skipping") : guardControl("prev", "skipping")) return;
    act("POST", dir > 0 ? "/api/player/next" : "/api/player/previous", {}).then(function () {
      /* Keep NOW PLAYING / NEXT UP in sync right after a skip. */
      setTimeout(loadQueue, demo ? 0 : 650);
    });
  }
  $("prev").addEventListener("click", function () { skipTrack(-1); });
  $("next").addEventListener("click", function () { skipTrack(1); });
  $("volume").addEventListener("input", function () {
    state.volumeLock = true;
    $("volume-val").textContent = $("volume").value;
    paintVol($("volume").value);
  });
  $("volume").addEventListener("change", function () {
    if (guardControl("volume", "volume")) { state.volumeLock = false; refreshPlayer(); return; }
    var pct = Number($("volume").value);
    if (pct > 0) state.lastVolume = pct;
    act("PUT", "/api/player/volume", { percent: pct }).then(function () { state.volumeLock = false; });
  });
  $("mute-btn").addEventListener("click", function () {
    var v = Number($("volume").value);
    if (v > 0) { state.lastVolume = v; setVolume(0); }
    else setVolume(state.lastVolume || 50);
  });
  $("seek").addEventListener("mousedown", function () { state.seeking = true; });
  $("seek").addEventListener("touchstart", function () { state.seeking = true; }, { passive: true });
  $("seek").addEventListener("change", function () {
    var dur = state.tickDuration || (currentItem() && currentItem().duration_ms) || 0;
    var ms = Math.round((Number($("seek").value) / 1000) * dur);
    seekTo(ms);
  });
  $("device").addEventListener("change", function () {
    var id = $("device").value;
    if (!id) return;
    act("PUT", "/api/player/device", { device_id: id, play: true });
  });
  $("lyrics-btn").addEventListener("click", toggleLyrics);
  ["library-btn", "library-btn-mini"].forEach(function (id) {
    $(id).addEventListener("click", toggleDrawer);
  });
  $("drawer-back").addEventListener("click", closeDrawer);
  $("speaker-btn").addEventListener("click", function (e) { e.stopPropagation(); toggleDevicePop($("speaker-btn")); });
  $("dev-pill").addEventListener("click", function (e) { e.stopPropagation(); toggleDevicePop($("dev-pill")); });
  ["library", "lyrics", "queue"].forEach(function (t) {
    $("tab-" + t).addEventListener("click", function () { setDrawerTab(t); });
  });
  $("list-back").addEventListener("click", function () { state.openPlaylist = null; renderLibrary(); $("track-list").scrollTop = 0; });
  $("pl-play").addEventListener("click", function () { playPlaylist(state.openPlaylist, false); });
  $("pl-shuffle").addEventListener("click", function () { playPlaylist(state.openPlaylist, true); });
  $("banner-close").addEventListener("click", function () { banner(""); });
  $("search-input").addEventListener("input", function () {
    state.searchQuery = $("search-input").value;
    if (state.searchTimer) clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(renderLibrary, demo ? 60 : 320);
  });
  $("search-input").addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (state.searchQuery) clearSearch(true);
      else { $("search-input").blur(); if (!isWide()) closeDrawer(); }
    }
  });
  $("search-clear").addEventListener("click", function () { clearSearch(true); $("search-input").focus(); });
  $("seek").addEventListener("input", function () {
    var dur = state.tickDuration || 0;
    var frac = Number($("seek").value) / 1000;
    paintScrub(frac);
    $("elapsed").textContent = fmt(Math.round(frac * dur));
    if (!lyricsVisible()) return;
    highlightLyrics(dur ? Math.round(frac * dur) : 0);
  });

  (function bindLyricsPanels() {
    [$("lyrics-panel"), $("wide-lyrics")].forEach(function (panel) {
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
    });
  })();

  document.addEventListener("contextmenu", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("input, textarea, a, .settings-pop, .rw-ctx-menu")) return;
    var inPlayer = t && t.closest && t.closest("#view-player");
    if (!inPlayer) return;
    e.preventDefault();
    var row = t.closest(".tr-row");
    var rowTrack = row && row._track ? row._track : null;
    state.ctxRow = rowTrack ? row : null;
    var ctxUri = null;
    if (rowTrack && !state.searchQuery && !state.openPlaylist) {
      (state.playlists || []).forEach(function (p) { if (p.id === state.chip) ctxUri = p.uri; });
    } else if (rowTrack && state.openPlaylist) ctxUri = state.openPlaylist.uri;
    openCtx(e.clientX, e.clientY, rowTrack, ctxUri);
  });

  document.addEventListener("pointerdown", function (e) {
    var t = e.target;
    if (!$("ctx").hidden && !(t.closest && t.closest("#ctx"))) closeCtx();
    if (state.devicePopOpen && !(t.closest && (t.closest("#device-pop") || t.closest("#speaker-btn") || t.closest("#dev-pill")))) closeDevicePop();
    if (state.settingsOpen && !(t.closest && (t.closest("#view-settings") || t.closest("#settings-btn") || t.closest("#settings-btn-mini") || t.closest("#settings-btn-wide")))) closeSettings();
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      hideTip();
      if (!$("ctx").hidden) { closeCtx(); return; }
      if (state.devicePopOpen) { closeDevicePop(); return; }
      if (state.settingsOpen) { closeSettings(); return; }
      if (!isWide() && state.drawerOpen) { closeDrawer(); return; }
      if (!isWide() && state.lyricsOpen) { setLyricsOpen(false); return; }
      if (isWide() && state.drawerTab !== "library") { setDrawerTab("library"); return; }
      return;
    }
    var t = e.target;
    var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (state.view === "view-player") focusSearch();
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (state.view !== "view-player") return;
    if (e.key === " " || e.code === "Space") {
      if (t && t.tagName === "BUTTON") return; // let the focused button activate itself
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      skipTrack(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      skipTrack(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setVolume(Number($("volume").value) + 5);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setVolume(Number($("volume").value) - 5);
    } else if (e.key === "l" || e.key === "L") {
      toggleLyrics();
    } else if (e.key === "p" || e.key === "P") {
      toggleDrawer();
    } else if (e.key === "/") {
      e.preventDefault();
      focusSearch();
    }
  });

  window.addEventListener("resize", function () {
    var wasWide = state.wide;
    syncModes();
    if (wasWide !== isWide()) {
      if (!isWide() && state.drawerTab === "lyrics") { state.lyricsOpen = true; state.drawerOpen = false; }
      if (isWide() && state.lyricsOpen && !state.drawerOpen) state.drawerTab = "lyrics";
      if (!isWide() && state.drawerTab !== "lyrics" && wasWide) { /* keep drawer closed in compact */ }
      syncModes();
      if (lyricsVisible()) loadLyrics(currentItem());
      // The wide right panel is always visible: make sure its content is rendered
      // even if the compact drawer was never opened (chips/tracks would be empty).
      if (isWide() && state.view === "view-player") {
        if (state.drawerTab === "queue") loadQueue();
        else if (state.drawerTab === "library") renderLibrary();
      }
    }
    placeDrawer();
    placeToast();
    closeCtx();
    closeDevicePop();
    if (state.settingsOpen) placeSettings();
    hideTip();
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

  syncModes();
  refreshStatus().then(refreshPlayer).then(function () {
    if (state.view === "view-player" && isWide()) {
      if (state.drawerTab === "queue") loadQueue();
      else if (state.drawerTab === "library") renderLibrary();
    }
  });

  /* =====================================================================
     callSPOT · Rosewood OS HIG posh pass: + New Playlist from the frontend,
     title bar "callSPOT · <playlist>", host toast forwarding.
     ===================================================================== */
  var RW_APP = "callSPOT";
  function rwPaintTitle() {
    var t = RW_APP;
    var p = state.openPlaylist;
    if (p && p.name && state.drawerTab === "library" && !state.searchQuery.trim()) t += " · " + p.name;
    else {
      var item = currentItem();
      if (item && item.title && state.view === "view-player") t += " · " + item.title;
    }
    var el = document.querySelector(".rw-win-title");
    if (el && el.textContent !== t) el.textContent = t;
    if (document.title !== t) document.title = t;
  }
  setInterval(rwPaintTitle, 400);
  rwPaintTitle();

  function rwHostedSpot() {
    var h = document.documentElement;
    if (h.getAttribute("data-rosewood-hosted") === "true" || h.getAttribute("data-rw-framed") === "true") return true;
    try { return window.self !== window.top; } catch (e) { return true; }
  }
  var rwToastBase = toast;
  toast = function (msg, kind) {
    rwToastBase(msg, kind);
    if (!msg || !rwHostedSpot()) return;
    try {
      window.parent.postMessage({ type: "rosewood:toast", message: String(msg), text: String(msg), kind: kind === "error" ? "error" : "success", rom: "cc.spt", source: RW_APP }, "*");
    } catch (e) { /* host bridge optional */ }
    /* The host draws the unified top-center toast; hide the in-ROM copy so it never shows twice. */
    var el = $("toast");
    if (el) el.classList.add("rw-forwarded");
  };

  /* ---- + New Playlist ---- */
  var rwNewPlBtn = document.createElement("button");
  rwNewPlBtn.type = "button";
  rwNewPlBtn.className = "rw-new-pl";
  rwNewPlBtn.id = "new-playlist";
  rwNewPlBtn.textContent = "+ New Playlist";
  rwNewPlBtn.setAttribute("data-rw-tip", "New playlist");
  var rwPlLabel = $("pl-browser-label");
  if (rwPlLabel) rwPlLabel.appendChild(rwNewPlBtn);

  var rwPlDlg = document.createElement("dialog");
  rwPlDlg.id = "newPlaylistDlg";
  rwPlDlg.className = "rw-modal";
  rwPlDlg.innerHTML = '<form method="dialog" id="newPlaylistForm">' +
    '<p class="rw-dlg-title">New playlist</p>' +
    '<label class="rw-dlg-label">Name <input id="newPlaylistName" type="text" maxlength="100" autocomplete="off" spellcheck="true" /></label>' +
    '<p class="rw-dlg-note" id="newPlaylistNote">A new private playlist in your Spotify library.</p>' +
    '<div class="rw-dlg-row"><button type="button" class="quiet-btn" id="newPlaylistCancel">Cancel</button>' +
    '<button type="submit" class="primary" id="newPlaylistOk">Create</button></div></form>';
  document.body.appendChild(rwPlDlg);
  var rwPlNote = $("newPlaylistNote");
  function rwOpenNewPlaylist() {
    if (rwPlDlg.open) { rwPlDlg.close(); return; }
    $("newPlaylistName").value = "";
    rwPlNote.textContent = demo ? "Preview: the playlist is added to the pretend library." : "A new private playlist in your Spotify library.";
    rwPlNote.classList.remove("is-bad");
    rwPlDlg.showModal();
    $("newPlaylistName").focus();
  }
  rwNewPlBtn.addEventListener("click", rwOpenNewPlaylist);
  $("newPlaylistCancel").addEventListener("click", function () { rwPlDlg.close("cancel"); });
  $("newPlaylistForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("newPlaylistName").value.replace(/\s+/g, " ").trim();
    if (!name) { rwPlNote.textContent = "Give the playlist a name."; rwPlNote.classList.add("is-bad"); return; }
    var done = function (pl) {
      rwPlDlg.close();
      state.playlists = (state.playlists || []).concat([pl]);
      if (demo) DEMO_PLAYLISTS.push({ id: pl.id, name: pl.name, tracks: [] });
      state.openPlaylist = null;
      renderLibrary();
      toast("Created playlist · " + pl.name);
    };
    if (demo) {
      done({ id: "demo-new-" + Date.now(), name: name, total: 0 });
      return;
    }
    json("POST", "/api/library/playlists", { name: name }).then(function (got) {
      if (got && got.ok && got.playlist) { done(got.playlist); return; }
      rwPlNote.classList.add("is-bad");
      if (got && got.needs_reauth) {
        rwPlNote.textContent = "Sign in again to let callSPOT create playlists.";
        toast("Sign in again to let callSPOT create playlists.", "error");
      } else if (got && got.signed_in === false) {
        rwPlNote.textContent = "Sign in with Spotify to create a playlist.";
      } else {
        rwPlNote.textContent = (got && got.error) || "Couldn't create the playlist. Please try again in a moment.";
      }
    });
  });

})();
