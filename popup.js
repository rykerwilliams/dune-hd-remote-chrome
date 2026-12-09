// Dune HD IR codes (NEC, customer code 00 BF). Value = the data byte.
// The IP Control API wants the 4 bytes reversed: e.g. RIGHT "00 BF 18 E7" -> "E718BF00".
const KEYS = {
  POWER: 0x43, POWER_ON: 0x5F, POWER_OFF: 0x5E, EJECT: 0x10, MUTE: 0x46, MODE: 0x45,
  A: 0x40, B: 0x1F, C: 0x00, D: 0x41,
  N1: 0x0B, N2: 0x0C, N3: 0x0D, N4: 0x0E, N5: 0x0F, N6: 0x01, N7: 0x11, N8: 0x12, N9: 0x13, N0: 0x0A,
  CLEAR: 0x05, SELECT: 0x42, VOL_UP: 0x52, VOL_DOWN: 0x53, PAGE_UP: 0x4B, PAGE_DOWN: 0x4C,
  SEARCH: 0x06, ZOOM: 0x02, SETUP: 0x4E,
  UP: 0x15, DOWN: 0x16, LEFT: 0x17, RIGHT: 0x18, ENTER: 0x14, RETURN: 0x04,
  INFO: 0x50, POPUP_MENU: 0x07, TOP_MENU: 0x51,
  PLAY: 0x48, PAUSE: 0x1E, PREV: 0x49, NEXT: 0x1D, STOP: 0x19, SLOW: 0x1A, REW: 0x1C, FWD: 0x1B,
  SUBTITLE: 0x54, AUDIO: 0x44,
  RECENT: 0x61, FAVORITES: 0x74, TV: 0x63, MOVIES: 0x47, MUSIC: 0x58,
};

const LABELS = {
  POWER: "Power", EJECT: "Eject", MUTE: "Mute", UP: "Up", DOWN: "Down", LEFT: "Left", RIGHT: "Right",
  ENTER: "OK", RETURN: "Back", REW: "Rewind", FWD: "Fast forward", PLAY: "Play / Pause", STOP: "Stop",
  PREV: "Previous", NEXT: "Next", PAUSE: "Pause", VOL_UP: "Volume up", VOL_DOWN: "Volume down",
  PAGE_UP: "Page up", PAGE_DOWN: "Page down",
};

const hex = n => n.toString(16).toUpperCase().padStart(2, "0");
const irCode = d => hex(0xFF - d) + hex(d) + "BF00";

const $ = id => document.getElementById(id);
// Players: [{ id, name, ip, port }]. cfg is the currently selected player.
let players = [];
let currentId = null;
let editingId = null; // player shown in the settings form; null = adding a new one
let cfg = { ip: "", port: "80" };

function cleanIp(v) {
  return v.trim().replace(/^https?:\/\//, "").replace(/[\/:].*$/, "");
}
// Only home-network addresses are allowed: private IPv4 ranges, link-local,
// and local names (single-label names like "dune", or .local / .lan / .home.arpa).
// Chrome permission patterns can't express IP ranges, so this is enforced here.
function isLocalHost(host) {
  host = String(host || "").toLowerCase();
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [+m[1], +m[2]];
    if ([m[1], m[2], m[3], m[4]].some(x => +x > 255)) return false;
    return a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254);
  }
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(host)) return false;
  return !host.includes(".") || /\.(local|lan|home\.arpa|internal)$/.test(host);
}

// Match patterns ignore the port, so this covers both port 80 and 11080.
const originPattern = ip => `http://${ip}/*`;

function base() {
  const host = cfg.port && cfg.port !== "80" ? `${cfg.ip}:${cfg.port}` : cfg.ip;
  return `http://${host}/cgi-bin/do`;
}

function setStatus(kind, text) {
  $("dot").className = "dot " + (kind || "");
  $("state").textContent = text;
}

function parseResult(xmlText) {
  const out = {};
  try {
    const doc = new DOMParser().parseFromString(xmlText, "text/xml");
    doc.querySelectorAll("param").forEach(p => (out[p.getAttribute("name")] = p.getAttribute("value")));
  } catch (_) {}
  return out;
}

const STATE_LABELS = {
  navigator: "Menu", standby: "Standby", black_screen: "Black screen",
  file_playback: "Playing file", dvd_playback: "Playing DVD", bluray_playback: "Playing Blu-ray",
};

async function call(params, quiet) {
  if (!cfg.ip) { showSettings(true); loadForm(null); setStatus("bad", "Add your player"); return null; }
  if (!isLocalHost(cfg.ip)) { setStatus("bad", "Blocked: not a home-network address"); return null; }
  const url = base() + "?" + new URLSearchParams(params).toString();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  if (!quiet) setStatus("busy", "Sending…");
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    const r = parseResult(await res.text());
    if (r.command_status && r.command_status !== "ok") {
      setStatus("bad", r.error_description || r.command_status);
    } else {
      const label = STATE_LABELS[r.player_state] || r.player_state || "Connected";
      setStatus("ok", players.length > 1 ? `${cfg.name}: ${label}` : label);
      updateNowPlaying(r);
    }
    return r;
  } catch (e) {
    setStatus("bad", "Can't reach " + (cfg.name || cfg.ip));
    return null;
  } finally {
    clearTimeout(t);
  }
}

const sendKey = k => KEYS[k] !== undefined && call({ cmd: "ir_code", ir_code: irCode(KEYS[k]) });

function flash(el) {
  if (!el) return;
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 120);
}

function showSettings(show) { $("settings").classList.toggle("hidden", !show); }

// Buttons
document.querySelectorAll("button[data-k]").forEach(b =>
  b.addEventListener("click", () => sendKey(b.dataset.k)));
document.querySelectorAll("button[data-cmd]").forEach(b =>
  b.addEventListener("click", () => call({ cmd: b.dataset.cmd })));

$("gear").addEventListener("click", () => {
  const show = $("settings").classList.contains("hidden");
  if (show) loadForm(currentId);
  showSettings(show);
});
$("openTab").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?tab=1") });
  window.close();
});
const playerById = id => players.find(p => p.id === id);
const persist = () => chrome.storage.local.set({ players, currentId });

function selectPlayer(id) {
  currentId = id;
  cfg = playerById(id) || { ip: "", port: "80" };
}

function renderPlayers() {
  const sel = $("player");
  sel.replaceChildren(...players.map(p => {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = `${p.name} (${p.ip})`;
    return o;
  }));
  sel.value = currentId || "";
  sel.classList.toggle("hidden", players.length < 2);
}

function loadForm(id) {
  editingId = id;
  const p = playerById(id);
  $("formTitle").textContent = p ? `Edit ${p.name}` : "Add a player";
  $("name").value = p ? p.name : "";
  $("ip").value = p ? p.ip : "";
  $("port").value = p ? p.port : "80";
  $("remove").classList.toggle("hidden", !p);
}

async function checkCurrent() {
  if (!cfg.ip) { showSettings(true); loadForm(null); setStatus("", "Add your player"); return; }
  let ok = false;
  try { ok = await chrome.permissions.contains({ origins: [originPattern(cfg.ip)] }); } catch (_) {}
  if (!ok) {
    showSettings(true); loadForm(currentId);
    setStatus("bad", "Click Save to allow access to " + cfg.name);
    return;
  }
  call({ cmd: "status" }, true);
}

$("save").addEventListener("click", async () => {
  const ip = cleanIp($("ip").value);
  if (!ip) { setStatus("bad", "Enter an IP address"); return; }
  if (!isLocalHost(ip)) { setStatus("bad", "Use a home-network address (e.g. 192.168.x.x or 10.x.x.x)"); return; }
  const port = $("port").value;
  const name = $("name").value.trim() || `Dune ${players.length + (editingId ? 0 : 1)}`;
  let p = playerById(editingId);
  if (p) Object.assign(p, { name, ip, port });
  else { p = { id: Date.now().toString(36), name, ip, port }; players.push(p); }
  selectPlayer(p.id);
  loadForm(p.id);
  renderPlayers();
  // Save first without awaiting: the permission prompt can close the popup, and
  // request() must run in the same click turn (no await before it).
  persist();
  let granted = false;
  try {
    granted = await chrome.permissions.request({ origins: [originPattern(ip)] });
  } catch (e) {
    setStatus("bad", "Permission error: " + e.message);
    return;
  }
  if (!granted) { setStatus("bad", "Access to the player was not allowed"); return; }
  const r = await call({ cmd: "status" });
  if (r) showSettings(false);
});

$("addNew").addEventListener("click", () => loadForm(null));

$("remove").addEventListener("click", async () => {
  const p = playerById(editingId);
  if (!p) return;
  players = players.filter(x => x.id !== p.id);
  // Drop Chrome's access to that address unless another saved player uses it.
  if (!players.some(x => x.ip === p.ip)) {
    try { await chrome.permissions.remove({ origins: [originPattern(p.ip)] }); } catch (_) {}
  }
  selectPlayer(players[0]?.id || null);
  await persist();
  renderPlayers();
  loadForm(currentId);
  if (currentId) { showSettings(false); checkCurrent(); }
  else { loadForm(null); setStatus("", "Add your player"); }
});

$("player").addEventListener("change", async e => {
  selectPlayer(e.target.value);
  lastKey = "";
  $("np").classList.add("hidden");
  await persist();
  loadForm(currentId);
  setStatus("busy", "Connecting to " + cfg.name + "…");
  checkCurrent();
});

let windowId = null;
$("openPanel").addEventListener("click", async () => {
  try {
    await chrome.sidePanel.open({ windowId });
    window.close();
  } catch (e) {
    setStatus("bad", "Couldn't open side panel");
  }
});

// ---------- Now playing ----------
let seeking = false;
const fmtTime = sec => {
  sec = Math.max(0, Math.floor(+sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s2 = String(sec % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s2}` : `${m}:${s2}`;
};

function updateNowPlaying(r) {
  const playing = /_playback$/.test(r.player_state || "");
  $("np").classList.toggle("hidden", !playing);
  if (!playing) return;
  const title = r.playback_caption || (r.playback_url || "").split("/").pop() || "Playing";
  $("npTitle").textContent = title;
  $("npTitle").title = title;
  const dur = +r.playback_duration || 0;
  $("npSeek").max = String(dur || 1);
  $("npSeek").disabled = !dur;
  $("npDur").textContent = fmtTime(dur);
  if (!seeking) {
    $("npSeek").value = r.playback_position || 0;
    $("npPos").textContent = fmtTime(r.playback_position);
  }
}

$("npSeek").addEventListener("input", e => { seeking = true; $("npPos").textContent = fmtTime(e.target.value); });
$("npSeek").addEventListener("change", async e => {
  await call({ cmd: "set_playback_state", position: String(Math.floor(e.target.value)) });
  seeking = false;
});

// ---------- Navigator (mirrors the file browser on the TV) ----------
let navTimer = null;
let lastUi = null;
let lastKey = "";

async function getUiState() {
  if (!cfg.ip || !isLocalHost(cfg.ip)) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch(base() + "?cmd=ui_state&result_syntax=json", { signal: ctrl.signal, cache: "no-store" });
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function iconFor(item) {
  const i = (item.icon || "").toLowerCase();
  if (/folder|dir/.test(i)) return "📁";
  if (/video|movie|dvd|bluray|bd_/.test(i)) return "🎬";
  if (/audio|music|song/.test(i)) return "🎵";
  if (/image|photo|picture/.test(i)) return "🖼️";
  if (/playlist/.test(i)) return "📃";
  if (/unknown|file/.test(i)) return "📄";
  return "•";
}

function renderNav(ui) {
  const list = $("navList");
  const msg = $("navMsg");
  if (!ui) {
    lastKey = "";
    list.replaceChildren();
    $("crumbs").replaceChildren();
    msg.textContent = "Can't reach " + (cfg.name || cfg.ip || "the player");
    return;
  }
  if (ui.player_state) {
    updateNowPlaying(ui);
    const label = STATE_LABELS[ui.player_state] || ui.player_state;
    setStatus("ok", players.length > 1 ? `${cfg.name}: ${label}` : label);
  }
  const screen = ui.ui_state && ui.ui_state.screen;
  if (!ui.ui_state) {
    lastKey = "";
    list.replaceChildren();
    $("crumbs").replaceChildren();
    msg.textContent = "This player's firmware doesn't support the Navigator (needs IP Control protocol 5 or newer).";
    return;
  }
  const filter = $("navFilter").value.trim().toLowerCase();
  const key = JSON.stringify([ui.ui_state.version, screen && screen.items_version, screen && screen.folder_id, filter, (ui.ui_state.dialogs || []).length]);
  if (key === lastKey) return;
  lastKey = key;

  // Breadcrumbs
  const path = (screen && screen.navigator_path) || [];
  const crumbs = $("crumbs");
  crumbs.replaceChildren();
  path.forEach((p, i) => {
    if (i) crumbs.append(" › ");
    const el = document.createElement(i === path.length - 1 ? "b" : "span");
    el.textContent = p;
    crumbs.append(el);
  });

  if (!screen || screen.type !== "navigator" || !Array.isArray(screen.items)) {
    list.replaceChildren();
    const playing = /_playback$/.test(ui.player_state || "");
    msg.textContent = playing
      ? "Playing on the TV. Click Back to return to the file list."
      : `The TV is showing a ${(screen && screen.type) || "different"} screen. Use the remote, or click Back.`;
    return;
  }

  const items = screen.items.filter(it => !filter || (it.caption || it.id || "").toLowerCase().includes(filter));
  const total = screen.items_total_count || screen.items.length;
  const dialogs = (ui.ui_state.dialogs || []).length;
  msg.textContent = dialogs
    ? "A menu or dialog is open on the TV — use the remote's arrows and OK."
    : filter
      ? `${items.length} of ${screen.items.length} items match`
      : total > screen.items.length ? `Showing ${screen.items.length} of ${total} items` : `${total} item${total === 1 ? "" : "s"}`;

  list.replaceChildren(...items.map(it => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.textContent = iconFor(it);
    ico.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.textContent = it.caption || it.id;
    b.append(ico, name);
    b.addEventListener("click", () => navAction("ui_action_enter", it.id));
    b.addEventListener("contextmenu", e => { e.preventDefault(); navAction("ui_action_popup_menu", it.id); });
    li.append(b);
    return li;
  }));
}

async function refreshNav() {
  lastUi = await getUiState();
  renderNav(lastUi);
}

async function navAction(cmd, itemId, extra) {
  const params = { cmd, ...(extra || {}) };
  if (itemId !== undefined) params.item_id = itemId;
  await call(params);
  setTimeout(refreshNav, 350);
}

$("navBack").addEventListener("click", () => navAction("ui_action_return"));
$("navTop").addEventListener("click", () => navAction("ui_action_return", undefined, { count: "-1" }));
$("navFilter").addEventListener("input", () => renderNav(lastUi));

function showTab(which) {
  const nav = which === "nav";
  $("nav").classList.toggle("hidden", !nav);
  $("remote").classList.toggle("hidden", nav);
  document.body.classList.toggle("navmode", nav);
  for (const [id, on] of [["tabRemote", !nav], ["tabNav", nav]]) {
    $(id).classList.toggle("active", on);
    $(id).setAttribute("aria-selected", String(on));
  }
  clearInterval(navTimer);
  if (nav) { lastKey = ""; refreshNav(); navTimer = setInterval(refreshNav, 1500); }
  chrome.storage.local.set({ tab: which });
}
$("tabRemote").addEventListener("click", () => showTab("remote"));
$("tabNav").addEventListener("click", () => showTab("nav"));

// Keep status and now-playing fresh while open.
setInterval(() => { if (cfg.ip && $("nav").classList.contains("hidden")) call({ cmd: "status" }, true); }, 3000);

// Keyboard shortcuts
const KEYMAP = {
  ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT",
  Enter: "ENTER", Backspace: "RETURN", Escape: "RETURN", " ": "PLAY",
  "+": "VOL_UP", "=": "VOL_UP", "-": "VOL_DOWN", m: "MUTE", i: "INFO",
  s: "STOP", ",": "REW", ".": "FWD", "[": "PREV", "]": "NEXT", p: "POWER", t: "SUBTITLE", a: "AUDIO",
};
for (let n = 0; n <= 9; n++) KEYMAP[String(n)] = "N" + n;

document.addEventListener("keydown", e => {
  if (e.target.matches("input, select")) return;
  if (!$("nav").classList.contains("hidden") && e.key === "Backspace") { e.preventDefault(); navAction("ui_action_return"); return; }
  const k = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase()];
  if (!k) return;
  e.preventDefault();
  sendKey(k);
  flash(document.querySelector(`button[data-k="${k}"]`));
});

// Init
(async () => {
  document.querySelectorAll("button[data-k]").forEach(b => {
    const label = LABELS[b.dataset.k];
    if (label) { b.setAttribute("aria-label", label); b.title = label; }
  });
  const isPanel = document.body.classList.contains("panel");
  if (new URLSearchParams(location.search).get("tab")) document.body.classList.add("tab");
  if (isPanel || document.body.classList.contains("tab")) {
    $("openTab").classList.add("hidden");
    $("openPanel").classList.add("hidden");
  }
  try { windowId = (await chrome.windows.getCurrent()).id; } catch (_) {}
  const saved = await chrome.storage.local.get(["players", "currentId", "ip", "port", "tab"]);
  players = Array.isArray(saved.players) ? saved.players : [];
  // Migrate the single-player setting from v1.1.
  if (!players.length && saved.ip) {
    players = [{ id: "p1", name: "Dune", ip: saved.ip, port: saved.port || "80" }];
    saved.currentId = "p1";
    await chrome.storage.local.remove(["ip", "port"]);
  }
  selectPlayer(playerById(saved.currentId) ? saved.currentId : players[0]?.id || null);
  await persist();
  renderPlayers();
  loadForm(currentId);
  await checkCurrent();
  if (saved.tab === "nav" && cfg.ip) showTab("nav");
})();
