// Home Theater Remote — controls Dune HD and Zidoo media players on your home network.

// ---------- Key tables ----------
// Dune HD IR codes (NEC, customer code 00 BF). Value = the data byte.
// The IP Control API wants the 4 bytes reversed: e.g. RIGHT "00 BF 18 E7" -> "E718BF00".
const DUNE_KEYS = {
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

// Zidoo HTTP remote keys (sent to /ZidooControlCenter/RemoteControl/sendkey?key=...).
const ZIDOO_KEYS = {
  POWER: "Key.PowerOn", POWER_ON: "Key.PowerOn", MUTE: "Key.Mute",
  A: "Key.UserDefine_A", B: "Key.UserDefine_B", C: "Key.UserDefine_C", D: "Key.UserDefine_D",
  N0: "Key.Number_0", N1: "Key.Number_1", N2: "Key.Number_2", N3: "Key.Number_3", N4: "Key.Number_4",
  N5: "Key.Number_5", N6: "Key.Number_6", N7: "Key.Number_7", N8: "Key.Number_8", N9: "Key.Number_9",
  CLEAR: "Key.Cancel", VOL_UP: "Key.VolumeUp", VOL_DOWN: "Key.VolumeDown",
  PAGE_UP: "Key.PageUP", PAGE_DOWN: "Key.PageDown",
  UP: "Key.Up", DOWN: "Key.Down", LEFT: "Key.Left", RIGHT: "Key.Right", ENTER: "Key.Ok", RETURN: "Key.Back",
  INFO: "Key.Info", POPUP_MENU: "Key.PopMenu", TOP_MENU: "Key.Menu",
  PLAY: "Key.MediaPlay.Pause", PAUSE: "Key.MediaPause", PREV: "Key.MediaPrev", NEXT: "Key.MediaNext",
  STOP: "Key.MediaStop", REW: "Key.MediaBackward", FWD: "Key.MediaForward",
  SUBTITLE: "Key.Subtitle", AUDIO: "Key.Audio", MOVIES: "Key.movie", MUSIC: "Key.music",
};
const ZIDOO_CMDS = { main_screen: "Key.Home", standby: "Key.PowerOn.Standby" };

const TYPES = {
  dune: { label: "Dune HD", ports: [["80", "80 (most models)"], ["11080", "11080 (Google-certified / ATV models)"]] },
  zidoo: { label: "Zidoo", ports: [["9529", "9529"]] },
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
// Players: [{ id, name, ip, port, type }]. cfg is the currently selected player.
let players = [];
let currentId = null;
let editingId = null; // player shown in the settings form; null = adding a new one
let cfg = { ip: "", port: "80", type: "dune" };
let lastLabel = "Connected";
const isZidoo = () => cfg.type === "zidoo";

function cleanIp(v) {
  return v.trim().replace(/^https?:\/\//, "").replace(/[/:].*$/, "");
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

// Match patterns ignore the port, so this covers 80, 11080 and 9529.
const originPattern = ip => `http://${ip}/*`;
const hostPort = (p = cfg) => (p.port && p.port !== "80" ? `${p.ip}:${p.port}` : p.ip);
const duneBase = () => `http://${hostPort()}/cgi-bin/do`;

function setStatus(kind, text) {
  $("dot").className = "dot " + (kind || "");
  $("state").textContent = text;
}
function setOk(label) {
  lastLabel = label;
  setStatus("ok", players.length > 1 ? `${cfg.name}: ${label}` : label);
}

async function fetchWithTimeout(url, ms = 4000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal, cache: "no-store" });
  } finally {
    clearTimeout(t);
  }
}

function guard() {
  if (!cfg.ip) { showSettings(true); loadForm(null); setStatus("bad", "Add your player"); return false; }
  if (!isLocalHost(cfg.ip)) { setStatus("bad", "Blocked: not a home-network address"); return false; }
  return true;
}

// ---------- Dune driver ----------
function parseResult(xmlText) {
  const out = {};
  try {
    const doc = new DOMParser().parseFromString(xmlText, "text/xml");
    doc.querySelectorAll("param").forEach(p => (out[p.getAttribute("name")] = p.getAttribute("value")));
  } catch (_) { /* not XML: return what we have */ }
  return out;
}

const STATE_LABELS = {
  navigator: "Menu", standby: "Standby", black_screen: "Black screen",
  file_playback: "Playing file", dvd_playback: "Playing DVD", bluray_playback: "Playing Blu-ray",
};

async function call(params, quiet) {
  if (!guard()) return null;
  const me = cfg;
  if (!quiet) setStatus("busy", "Sending…");
  try {
    const res = await fetchWithTimeout(duneBase() + "?" + new URLSearchParams(params).toString());
    const r = parseResult(await res.text());
    if (cfg !== me) return null; // a different player was selected meanwhile
    if (!r.command_status && !r.protocol_version && !r.player_state) {
      setStatus("bad", `${me.name || me.ip} didn't answer like a Dune player. Check its type, IP and port.`);
      return null;
    }
    if (r.command_status && r.command_status !== "ok") {
      setStatus("bad", r.error_description || r.command_status);
    } else {
      setOk(STATE_LABELS[r.player_state] || r.player_state || "Connected");
      updateNowPlaying(r);
    }
    return r;
  } catch (e) {
    if (cfg === me) setStatus("bad", "Can't reach " + (me.name || me.ip));
    return null;
  }
}

// ---------- Zidoo driver ----------
// Zidoo hands out some paths already form-encoded, the way Java's URLEncoder writes them:
// "/" as %2F and spaces as "+" ("%2Fmnt%2Fnfs%2F10.0.0.33%23media%2FMy+Movie"). Others are
// plain ("/mnt/nfs/", "10.0.0.33"). An encoded path never contains a raw "/".
const zIsEncoded = p => !String(p).includes("/") && String(p).includes("%");
function zPlainPath(p) {
  p = String(p);
  if (!zIsEncoded(p)) return p;
  try { return decodeURIComponent(p.replace(/\+/g, " ")); } catch (_) { return p; }
}
// Encoded paths go back exactly as the Zidoo wrote them (it reads its own encoding best);
// plain ones are encoded once.
function zQuery(params) {
  if (!params) return "";
  return "?" + Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${k === "path" && zIsEncoded(v) ? v : encodeURIComponent(v)}`)
    .join("&");
}
// Zidoo's "name" can arrive garbled for non-English characters ("Â¡Hola Amigos!"),
// while the path is encoded correctly, so take the name from the path when possible.
// The garbling is UTF-8 read as Latin-1/Windows-1252, which leaves telltale "Â", "Ã" or "â€".
function zName(item) {
  const name = String(item.name || "");
  if (!/[ÂÃ]|â€/.test(name)) return name;
  const plain = zPlainPath(item.path || "");
  const last = plain.includes("/") ? plain.replace(/\/+$/, "").split("/").pop() : "";
  return last || name;
}

async function zCall(path, params, quiet) {
  if (!guard()) return null;
  const me = cfg;
  if (!quiet) setStatus("busy", "Sending…");
  let j;
  try {
    const res = await fetchWithTimeout(`http://${hostPort()}/${path}${zQuery(params)}`);
    const text = await res.text();
    if (cfg !== me) return null; // a different player was selected meanwhile
    try { j = JSON.parse(text); } catch (_) { j = null; }
  } catch (e) {
    if (cfg === me) setStatus("bad", "Can't reach " + (me.name || me.ip));
    return null;
  }
  if (!j || typeof j !== "object" || !("status" in j)) {
    setStatus("bad", `${me.name || me.ip} didn't answer like a Zidoo player. Check its type and IP.`);
    return null;
  }
  if (!quiet) setOk(lastLabel);
  return j;
}
const zKey = key => zCall("ZidooControlCenter/RemoteControl/sendkey", { key });

// ---------- Common actions ----------
function sendKey(k) {
  if (isZidoo()) return ZIDOO_KEYS[k] ? zKey(ZIDOO_KEYS[k]) : null;
  return DUNE_KEYS[k] !== undefined ? call({ cmd: "ir_code", ir_code: irCode(DUNE_KEYS[k]) }) : null;
}

function sendCmd(cmd) {
  if (isZidoo()) return ZIDOO_CMDS[cmd] ? zKey(ZIDOO_CMDS[cmd]) : null;
  return call({ cmd });
}

// Path of the file the Zidoo is playing (plain form), so the Navigator can open its folder.
let zPlaying = null;

async function refreshStatus(quiet) {
  if (!isZidoo()) return call({ cmd: "status" }, quiet);
  const j = await zCall("ZidooVideoPlay/getPlayStatus", null, true);
  if (!j) return null;
  const v = j.status === 200 && j.video;
  zPlaying = v && v.path ? zPlainPath(v.path) : null;
  if (v && v.path) {
    setOk(v.status === 1 ? "Playing" : v.status === 2 ? "Paused" : "Stopped");
    showNowPlaying({
      playing: true,
      title: v.title || String(v.path).split("/").pop(),
      pos: (+v.currentPosition || 0) / 1000,
      dur: (+v.duration || 0) / 1000,
    });
  } else {
    setOk("Ready");
    showNowPlaying({ playing: false });
  }
  return j;
}

function flash(el) {
  if (!el) return;
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 120);
}

function showSettings(show) { $("settings").classList.toggle("hidden", !show); }

// Grey out buttons the selected player type doesn't have.
function applyTypeUI() {
  document.querySelectorAll("button[data-k]").forEach(b => {
    const k = b.dataset.k;
    b.disabled = isZidoo() ? !ZIDOO_KEYS[k] : DUNE_KEYS[k] === undefined;
  });
  document.querySelectorAll("button[data-cmd]").forEach(b => {
    b.disabled = isZidoo() && !ZIDOO_CMDS[b.dataset.cmd];
  });
  $("navMenuHint").textContent = isZidoo()
    ? "Click a folder to open it or a file to play it"
    : "Click to open or play · right-click for the item's menu on the TV";
}

// Buttons
document.querySelectorAll("button[data-k]").forEach(b =>
  b.addEventListener("click", () => sendKey(b.dataset.k)));
document.querySelectorAll("button[data-cmd]").forEach(b =>
  b.addEventListener("click", () => sendCmd(b.dataset.cmd)));

$("gear").addEventListener("click", () => {
  const show = $("settings").classList.contains("hidden");
  if (show) loadForm(currentId);
  showSettings(show);
});
$("openTab").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?tab=1") });
  window.close();
});

// ---------- Players ----------
const playerById = id => players.find(p => p.id === id);
const persist = () => chrome.storage.local.set({ players, currentId });

function selectPlayer(id) {
  currentId = id;
  cfg = playerById(id) || { ip: "", port: "80", type: "dune" };
  applyTypeUI();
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

function fillPorts(type, value) {
  const sel = $("port");
  sel.replaceChildren(...TYPES[type].ports.map(([v, label]) => {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = label;
    return o;
  }));
  sel.value = TYPES[type].ports.some(([v]) => v === value) ? value : TYPES[type].ports[0][0];
}

function loadForm(id) {
  editingId = id;
  const p = playerById(id);
  $("formTitle").textContent = p ? `Edit ${p.name}` : "Add a player";
  $("ptype").value = p ? p.type : "dune";
  $("name").value = p ? p.name : "";
  $("ip").value = p ? p.ip : "";
  fillPorts($("ptype").value, p ? p.port : "");
  $("remove").classList.toggle("hidden", !p);
}

$("ptype").addEventListener("change", e => fillPorts(e.target.value, ""));

async function checkCurrent() {
  if (!cfg.ip) { showSettings(true); loadForm(null); setStatus("", "Add your player"); return; }
  let ok = false;
  try { ok = await chrome.permissions.contains({ origins: [originPattern(cfg.ip)] }); } catch (_) { /* treat as not granted */ }
  if (!ok) {
    showSettings(true); loadForm(currentId);
    setStatus("bad", "Click Save to allow access to " + cfg.name);
    return;
  }
  await refreshStatus(true);
}

async function savePlayer({ name, ip, port, type }) {
  if (!ip) { setStatus("bad", "Enter an IP address"); return; }
  if (!isLocalHost(ip)) { setStatus("bad", "Use a home-network address (e.g. 192.168.x.x or 10.x.x.x)"); return; }
  name = name || `${TYPES[type].label} ${players.length + (editingId ? 0 : 1)}`;
  let p = playerById(editingId);
  const oldIp = p && p.ip;
  if (p) Object.assign(p, { name, ip, port, type });
  else { p = { id: Date.now().toString(36), name, ip, port, type }; players.push(p); }
  selectPlayer(p.id);
  loadForm(p.id);
  renderPlayers();
  // Save first without awaiting: the permission prompt can close the popup, and
  // request() must run in the same click turn (no await before it).
  persist();
  let granted;
  try {
    granted = await chrome.permissions.request({ origins: [originPattern(ip)] });
  } catch (e) {
    setStatus("bad", "Permission error: " + e.message);
    return;
  }
  if (!granted) { setStatus("bad", "Access to the player was not allowed"); return; }
  if (oldIp && oldIp !== ip && !players.some(x => x.ip === oldIp)) {
    try { await chrome.permissions.remove({ origins: [originPattern(oldIp)] }); } catch (_) { /* already gone */ }
  }
  resetNav();
  const r = await refreshStatus();
  if (r) showSettings(false);
}

$("save").addEventListener("click", () => {
  const type = $("ptype").value;
  savePlayer({ name: $("name").value.trim(), ip: cleanIp($("ip").value), port: $("port").value, type });
});

$("addNew").addEventListener("click", () => loadForm(null));

$("remove").addEventListener("click", async () => {
  const p = playerById(editingId);
  if (!p) return;
  players = players.filter(x => x.id !== p.id);
  // Drop Chrome's access to that address unless another saved player uses it.
  if (!players.some(x => x.ip === p.ip)) {
    try { await chrome.permissions.remove({ origins: [originPattern(p.ip)] }); } catch (_) { /* already gone */ }
  }
  selectPlayer(players[0]?.id || null);
  resetNav();
  await persist();
  renderPlayers();
  loadForm(currentId);
  if (currentId) { showSettings(false); await checkCurrent(); if (!$("nav").classList.contains("hidden")) showTab("nav"); }
  else { loadForm(null); setStatus("", "Add your player"); }
});

$("player").addEventListener("change", async e => {
  selectPlayer(e.target.value);
  resetNav();
  await persist();
  loadForm(currentId);
  setStatus("busy", "Connecting to " + cfg.name + "…");
  await checkCurrent();
  if (!$("nav").classList.contains("hidden")) showTab("nav");
});

// Keep the remote open beside the page: Chrome's side panel, or Firefox's sidebar.
// Both must be opened straight from the click, so nothing is awaited before them.
let windowId = null;
const sidebarApi = globalThis.browser && globalThis.browser.sidebarAction;
const hasSidePanel = !!(chrome.sidePanel || sidebarApi);
$("openPanel").addEventListener("click", async () => {
  try {
    if (chrome.sidePanel) await chrome.sidePanel.open({ windowId });
    else await sidebarApi.open();
    window.close();
  } catch (e) {
    setStatus("bad", "Couldn't open the side panel");
  }
});

// ---------- Find players on the network ----------
// Without access to an address, the extension can only tell whether something
// answers there, not what it is. Port 9529 is Zidoo's control port, so a reply
// there is very likely a Zidoo. Many devices answer on port 80, so those are
// listed as "possible Dune" and confirmed after you add one.
async function probe(url, ms = 1500) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    await fetch(url, { mode: "no-cors", signal: ctrl.signal, cache: "no-store" });
    return true;
  } catch (_) {
    return false;
  } finally {
    clearTimeout(t);
  }
}

function scanPrefix() {
  const sources = [cleanIp($("ip").value), cfg.ip, ...players.map(p => p.ip)];
  for (const ip of sources) {
    const m = String(ip || "").match(/^(\d+\.\d+\.\d+)\.\d+$/);
    if (m && isLocalHost(ip)) return m[1];
  }
  return "192.168.1";
}

let scanning = false;
$("scan").addEventListener("click", async () => {
  if (scanning) return;
  scanning = true;
  const prefix = scanPrefix();
  const known = new Set(players.map(p => p.ip));
  const list = $("scanList");
  list.replaceChildren();
  const found = [];
  const hosts = Array.from({ length: 254 }, (_, i) => `${prefix}.${i + 1}`);
  let done = 0;
  const worker = async () => {
    while (hosts.length) {
      const ip = hosts.shift();
      const [zidoo, web] = await Promise.all([probe(`http://${ip}:9529/`), probe(`http://${ip}/`)]);
      if (zidoo) found.push({ ip, type: "zidoo" });
      else if (web) found.push({ ip, type: "dune" });
      done++;
      $("scanMsg").textContent = `Checking ${prefix}.1–254… ${Math.round(done / 2.54)}%`;
    }
  };
  await Promise.all(Array.from({ length: 24 }, worker));
  scanning = false;
  found.sort((a, b) => (a.type === b.type ? +a.ip.split(".")[3] - +b.ip.split(".")[3] : a.type === "zidoo" ? -1 : 1));
  $("scanMsg").textContent = found.length
    ? `Found ${found.length} device${found.length === 1 ? "" : "s"} on ${prefix}.x. Click one to fill in the form.`
    : `Nothing answered on ${prefix}.x.`;
  list.replaceChildren(...found.map(f => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    const saved = known.has(f.ip);
    b.textContent = `${f.type === "zidoo" ? "🎬 Zidoo player" : "🌐 Web device (could be a Dune)"} — ${f.ip}${saved ? " · already added" : ""}`;
    b.disabled = saved;
    b.addEventListener("click", () => {
      loadForm(null);
      $("ptype").value = f.type;
      fillPorts(f.type, "");
      $("ip").value = f.ip;
      $("name").focus();
      $("scanMsg").textContent = "Give it a name and click Save & test.";
    });
    li.append(b);
    return li;
  }));
});

// ---------- Now playing ----------
let seeking = false;
const fmtTime = sec => {
  sec = Math.max(0, Math.floor(+sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s2 = String(sec % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s2}` : `${m}:${s2}`;
};

function showNowPlaying({ playing, title, pos, dur }) {
  $("np").classList.toggle("hidden", !playing);
  if (!playing) return;
  $("npTitle").textContent = title || "Playing";
  const canJump = isZidoo() && !!zPlaying && zPlaying.startsWith("/");
  $("npTitle").title = canJump ? `${title} — click to show its folder` : title || "";
  $("npTitle").classList.toggle("link", canJump);
  $("npSeek").max = String(Math.floor(dur) || 1);
  $("npSeek").disabled = !dur;
  $("npDur").textContent = fmtTime(dur);
  if (!seeking) {
    $("npSeek").value = Math.floor(pos || 0);
    $("npPos").textContent = fmtTime(pos);
  }
}

// Dune status -> now playing
function updateNowPlaying(r) {
  if (!r.player_state) return;
  showNowPlaying({
    playing: /_playback$/.test(r.player_state),
    title: r.playback_caption || (r.playback_url || "").split("/").pop(),
    pos: +r.playback_position || 0,
    dur: +r.playback_duration || 0,
  });
}

$("npTitle").addEventListener("click", () => {
  if (!isZidoo() || !zPlaying) return;
  if ($("nav").classList.contains("hidden")) showTab("nav");
  else { navGen++; zShowPlaying(); }
});

$("npSeek").addEventListener("input", e => { seeking = true; $("npPos").textContent = fmtTime(e.target.value); });
$("npSeek").addEventListener("change", async e => {
  const sec = Math.floor(e.target.value);
  if (isZidoo()) {
    // The Zidoo API spells this parameter "positon"; "position" is sent too in case firmware fixes it.
    await zCall("ZidooVideoPlay/seekTo", { positon: String(sec * 1000), position: String(sec * 1000) });
  } else {
    await call({ cmd: "set_playback_state", position: String(sec) });
  }
  seeking = false;
});

// ---------- Navigator ----------
let navTimer = null;
let lastKey = "";
let navItems = []; // [{ label, icon, onClick, onMenu }]
let navGen = 0;    // bumped whenever what the Navigator should show changes; older replies are dropped
let zBusy = false;

function resetNav() {
  navGen++;
  lastKey = "";
  zStack = [];
  zPlaying = null;
  zBusy = false;
  $("navFilter").value = "";
  renderCrumbs([]);
  navMessage("");
  $("np").classList.add("hidden");
}

function renderCrumbs(path) {
  const crumbs = $("crumbs");
  crumbs.replaceChildren();
  path.forEach((p, i) => {
    if (i) crumbs.append(" › ");
    const el = document.createElement(i === path.length - 1 ? "b" : "span");
    el.textContent = p;
    crumbs.append(el);
  });
}

function renderList(items, msgOverride) {
  navItems = items;
  const filter = $("navFilter").value.trim().toLowerCase();
  const shown = items.filter(it => !filter || it.label.toLowerCase().includes(filter));
  $("navMsg").textContent = msgOverride || (filter
    ? `${shown.length} of ${items.length} items match`
    : `${items.length} item${items.length === 1 ? "" : "s"}`);
  $("navList").replaceChildren(...shown.map(it => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    const ico = document.createElement("span");
    ico.className = "ico";
    ico.textContent = it.icon;
    ico.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.textContent = it.label;
    b.append(ico, name);
    if (it.playing) {
      b.classList.add("playing");
      b.setAttribute("aria-current", "true");
      name.title = "Now playing";
    }
    b.addEventListener("click", it.onClick);
    if (it.onMenu) b.addEventListener("contextmenu", e => { e.preventDefault(); it.onMenu(); });
    li.append(b);
    return li;
  }));
}

function navMessage(text) {
  navItems = [];
  $("navList").replaceChildren();
  $("navMsg").textContent = text;
}

// --- Dune: mirrors the file browser on the TV ---
async function getUiState() {
  if (!cfg.ip || !isLocalHost(cfg.ip)) return null;
  try {
    const res = await fetchWithTimeout(duneBase() + "?cmd=ui_state&result_syntax=json");
    const text = await res.text();
    // Firmware without ui_state answers with an XML error instead of JSON.
    try { return JSON.parse(text); } catch (_) { return parseResult(text); }
  } catch (_) {
    return null;
  }
}

function duneIcon(item) {
  const i = (item.icon || "").toLowerCase();
  if (/folder|dir/.test(i)) return "📁";
  if (/video|movie|dvd|bluray|bd_/.test(i)) return "🎬";
  if (/audio|music|song/.test(i)) return "🎵";
  if (/image|photo|picture/.test(i)) return "🖼️";
  if (/playlist/.test(i)) return "📃";
  if (/unknown|file/.test(i)) return "📄";
  return "•";
}

function renderDune(ui) {
  if (!ui) { lastKey = ""; renderCrumbs([]); navMessage("Can't reach " + (cfg.name || cfg.ip || "the player")); return; }
  if (ui.player_state) {
    updateNowPlaying(ui);
    setOk(STATE_LABELS[ui.player_state] || ui.player_state);
  }
  if (!ui.ui_state) {
    lastKey = ""; renderCrumbs([]);
    navMessage("This player's firmware doesn't support the Navigator (needs IP Control protocol 5 or newer).");
    return;
  }
  const screen = ui.ui_state.screen;
  const dialogs = (ui.ui_state.dialogs || []).length;
  const key = JSON.stringify([ui.ui_state.version, screen && screen.items_version, screen && screen.folder_id, dialogs]);
  if (key === lastKey) return;
  lastKey = key;
  renderCrumbs((screen && screen.navigator_path) || []);
  if (!screen || screen.type !== "navigator" || !Array.isArray(screen.items)) {
    navMessage(/_playback$/.test(ui.player_state || "")
      ? "Playing on the TV. Click Back to return to the file list."
      : `The TV is showing a ${(screen && screen.type) || "different"} screen. Use the remote, or click Back.`);
    return;
  }
  const total = screen.items_total_count || screen.items.length;
  renderList(screen.items.map(it => ({
    label: it.caption || it.id,
    icon: duneIcon(it),
    onClick: () => duneNav("ui_action_enter", it.id),
    onMenu: () => duneNav("ui_action_popup_menu", it.id),
  })), dialogs ? "A menu or dialog is open on the TV — use the remote's arrows and OK."
     : total > screen.items.length ? `Showing ${screen.items.length} of ${total} items` : "");
}

async function refreshDune() {
  const me = cfg, gen = navGen;
  const ui = await getUiState();
  if (cfg !== me || gen !== navGen || isZidoo()) return;
  renderDune(ui);
}

async function duneNav(cmd, itemId, extra) {
  const params = { cmd, ...(extra || {}) };
  if (itemId !== undefined) params.item_id = itemId;
  await call(params);
  setTimeout(refreshDune, 350);
}

// --- Zidoo: browses the player's storage directly ---
let zStack = []; // [{ name, path, type, kind }]

// Zidoo type codes: 0 folder, 1 music, 2 video, 3 image, ...; 1000+ are storage
// (1000 hdd, 1001/1002 usb, 1003 sd card, 1004 nfs, 1005 smb) — shares and hosts
// inside network storage keep those codes, so anything 1000+ is opened, not played.
const isNetType = t => t === 1004 || t === 1005;
const isStorageType = t => +t >= 1000;

function zIcon(it) {
  if (it.kind === "device") return isNetType(it.type) ? "🌐" : "💽";
  if (it.kind === "host") return "🖥️";
  if (isStorageType(it.type)) return "🌐";
  if (it.isBDMV || it.isBluray) return "💿";
  return { 0: "📁", 1: "🎵", 2: "🎬", 3: "🖼️" }[it.type] || "📄";
}

const zErr = j => (j ? ` (player said: ${j.msg || "status " + j.status})` : " (no reply)");

async function zLoad() {
  const gen = ++navGen;
  zBusy = true;
  try {
    await zLoadInner(gen);
  } finally {
    if (gen === navGen) zBusy = false;
  }
}

async function zLoadInner(gen) {
  const stale = () => gen !== navGen || !isZidoo();
  renderCrumbs(["Devices", ...zStack.map(s => s.name)]);
  $("navMsg").textContent = "Loading…";
  const top = zStack[zStack.length - 1];
  let items = null;
  let j = null;
  if (!top) {
    j = await zCall("ZidooFileControl/getDevices", null, true);
    if (stale()) return;
    if (j && j.status === 200) {
      items = (j.devices || []).map(d => ({ name: d.name, path: d.path, type: d.type, kind: "device", netType: isNetType(d.type) ? d.type : 0 }));
    }
  } else if (top.kind === "device" && isNetType(top.type)) {
    // Saved NFS/SMB servers. Some firmware only answers with the SMB code, so retry with it.
    for (const type of [top.type, 1005]) {
      j = await zCall("ZidooFileControl/getHost", { path: top.path, type: String(type) }, true);
      if (stale()) return;
      if (j && j.status === 200 && (j.hosts || []).length) break;
    }
    if (j && j.status === 200) {
      items = (j.hosts || []).map(h => ({
        name: String(h.name || h.ip).split("/").pop() || h.ip,
        path: h.ip || h.path, type: h.type != null ? h.type : top.type, kind: "host", netType: top.type,
      }));
    }
  } else {
    // Network hosts/shares are listed with their storage code; plain folders with 0.
    // Inside NFS/SMB storage, fall back to the network's code if plain 0 is refused.
    const types = top.kind === "host" || isStorageType(top.type)
      ? [top.type, 0]
      : top.netType ? [0, top.netType] : [0];
    // An NFS/SMB folder asked for with the wrong code can come back "OK" but empty,
    // so an empty answer also moves on to the next code.
    let firstOk = null;
    for (const type of types) {
      j = await zCall("ZidooFileControl/getFileList", { path: top.path, type: String(type) }, true);
      if (stale()) return;
      if (j && j.status === 200) {
        if ((j.filelist || []).length) break;
        firstOk = firstOk || j;
      }
    }
    if (!(j && j.status === 200 && (j.filelist || []).length) && firstOk) j = firstOk;
    if (j && j.status === 200) {
      items = (j.filelist || []).map(f => ({
        name: zName(f), path: f.path, type: f.type, isBDMV: f.isBDMV, isBluray: f.isBluray,
        kind: (f.type === 0 && !f.isBDMV) || isStorageType(f.type) ? "folder" : "file",
        netType: isNetType(f.type) ? f.type : top.netType,
      }));
    }
  }
  if (!items) { navMessage("Couldn't load this folder" + zErr(j) + ". Click Back to try another."); return; }
  if (!items.length) { renderList([], "This folder is empty — or the player couldn't read it. Click Back to go up."); return; }
  renderList(items.map(it => {
    const playing = !!zPlaying && it.kind === "file" && zPlainPath(it.path) === zPlaying;
    return { label: it.name, icon: playing ? "▶️" : zIcon(it), playing, onClick: () => zOpen(it) };
  }));
  const current = $("navList").querySelector("button.playing");
  if (current) current.scrollIntoView({ block: "center" });
}

async function zOpen(it) {
  if (zBusy) return; // the list on screen is about to be replaced
  if (it.kind === "file") {
    $("navMsg").textContent = "Starting " + it.name + "…";
    const j = await zCall("ZidooFileControl/openFile", { path: it.path, videoplaymode: "0" });
    $("navMsg").textContent = j && j.status === 200 ? "Playing on the TV." : "The player couldn't open that file" + zErr(j) + ".";
    setTimeout(() => refreshStatus(true), 1500);
    return;
  }
  zStack.push(it);
  $("navFilter").value = "";
  zLoad();
}

// Rebuild the Navigator path (device › server › share › folders) for a file on the Zidoo,
// e.g. "/mnt/nfs/10.0.0.33#media/movies/Nosferatu [1922]/Nosferatu.mkv". Network storage is mounted as
// "<device path>/<server>#<share>/...". Returns null if the file isn't under a known device.
async function zStackFor(filePath) {
  if (!filePath || !filePath.startsWith("/")) return null;
  const j = await zCall("ZidooFileControl/getDevices", null, true);
  const devices = (j && j.status === 200 && j.devices) || [];
  const under = d => d.path && filePath.startsWith(d.path.replace(/\/+$/, "") + "/");
  const dev = devices.filter(under).sort((a, b) => b.path.length - a.path.length)[0];
  if (!dev) return null;
  const root = dev.path.replace(/\/+$/, "");
  const parts = filePath.slice(root.length).split("/").filter(Boolean);
  parts.pop(); // the file itself
  const net = isNetType(dev.type) ? dev.type : 0;
  const stack = [{ name: dev.name, path: dev.path, type: dev.type, kind: "device", netType: net }];
  let cur = root;
  if (net && parts.length) {
    const first = parts.shift();
    const hash = first.indexOf("#");
    const server = hash >= 0 ? first.slice(0, hash) : first;
    stack.push({ name: server, path: server, type: dev.type, kind: "host", netType: net });
    cur = `${root}/${first}`;
    if (hash >= 0) stack.push({ name: first.slice(hash + 1), path: cur, type: 0, kind: "folder", netType: net });
  }
  for (const p of parts) {
    cur += "/" + p;
    stack.push({ name: p, path: cur, type: 0, kind: "folder", netType: net });
  }
  return stack;
}

// Open the Navigator at the playing file's folder (Zidoo). Falls back to wherever it was.
async function zShowPlaying() {
  const gen = navGen;
  const stack = await zStackFor(zPlaying);
  if (gen !== navGen || !isZidoo()) return;
  if (stack) { zStack = stack; $("navFilter").value = ""; }
  zLoad();
}

// --- Navigator controls ---
$("navBack").addEventListener("click", () => {
  if (isZidoo()) { if (zStack.length) { zStack.pop(); $("navFilter").value = ""; zLoad(); } else zLoad(); }
  else duneNav("ui_action_return");
});
$("navTop").addEventListener("click", () => {
  if (isZidoo()) { zStack = []; $("navFilter").value = ""; zLoad(); }
  else duneNav("ui_action_return", undefined, { count: "-1" });
});
$("navFilter").addEventListener("input", () => renderList(navItems));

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
  navGen++;
  if (nav) {
    if (isZidoo()) { if (zPlaying) zShowPlaying(); else zLoad(); }
    else { lastKey = ""; refreshDune(); navTimer = setInterval(refreshDune, 1500); }
  }
  chrome.storage.local.set({ tab: which });
}
$("tabRemote").addEventListener("click", () => showTab("remote"));
$("tabNav").addEventListener("click", () => showTab("nav"));

// Keep status and now-playing fresh while open (the Dune navigator refreshes its own).
setInterval(() => {
  if (!cfg.ip) return;
  if (isZidoo() || $("nav").classList.contains("hidden")) refreshStatus(true);
}, 3000);

// ---------- Keyboard shortcuts ----------
const KEYMAP = {
  ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT",
  Enter: "ENTER", Backspace: "RETURN", Escape: "RETURN", " ": "PLAY",
  "+": "VOL_UP", "=": "VOL_UP", "-": "VOL_DOWN", m: "MUTE", i: "INFO",
  s: "STOP", ",": "REW", ".": "FWD", "[": "PREV", "]": "NEXT", p: "POWER", t: "SUBTITLE", a: "AUDIO",
};
for (let n = 0; n <= 9; n++) KEYMAP[String(n)] = "N" + n;

document.addEventListener("keydown", e => {
  if (e.target.matches("input, select")) return;
  // Enter/Space on a focused button (a Navigator item, Save, a tab…) should press that button.
  if ((e.key === "Enter" || e.key === " ") && e.target.closest("button") && !e.target.closest("button[data-k]")) return;
  if (!$("nav").classList.contains("hidden") && e.key === "Backspace") { e.preventDefault(); $("navBack").click(); return; }
  const k = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase()];
  if (!k) return;
  e.preventDefault();
  sendKey(k);
  flash(document.querySelector(`button[data-k="${k}"]`));
});

// ---------- Init ----------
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
  if (!hasSidePanel) $("openPanel").classList.add("hidden");
  try { windowId = (await chrome.windows.getCurrent()).id; } catch (_) { /* side panel button will report it */ }
  const saved = await chrome.storage.local.get(["players", "currentId", "ip", "port", "tab"]);
  players = Array.isArray(saved.players) ? saved.players : [];
  // Migrate the single-player setting from v1.1.
  if (!players.length && saved.ip) {
    players = [{ id: "p1", name: "Dune", ip: saved.ip, port: saved.port || "80" }];
    saved.currentId = "p1";
    await chrome.storage.local.remove(["ip", "port"]);
  }
  // Players saved before Zidoo support are Dunes.
  players.forEach(p => { if (!p.type) p.type = "dune"; });
  selectPlayer(playerById(saved.currentId) ? saved.currentId : players[0]?.id || null);
  await persist();
  renderPlayers();
  loadForm(currentId);
  await checkCurrent();
  if (saved.tab === "nav" && cfg.ip) showTab("nav");
})();
