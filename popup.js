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
let cfg = { ip: "", port: "80" };

function cleanIp(v) {
  return v.trim().replace(/^https?:\/\//, "").replace(/[\/:].*$/, "");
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
  if (!cfg.ip) { showSettings(true); setStatus("bad", "Set the player IP"); return null; }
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
      setStatus("ok", STATE_LABELS[r.player_state] || r.player_state || "Connected");
    }
    return r;
  } catch (e) {
    setStatus("bad", "Can't reach " + cfg.ip);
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

$("gear").addEventListener("click", () => showSettings($("settings").classList.contains("hidden")));
$("openTab").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?tab=1") });
  window.close();
});
$("save").addEventListener("click", async () => {
  const ip = cleanIp($("ip").value);
  if (!ip) { setStatus("bad", "Enter an IP address"); return; }
  cfg.ip = ip;
  cfg.port = $("port").value;
  // Save first without awaiting: the permission prompt can close the popup, and
  // request() must run in the same click turn (no await before it).
  chrome.storage.local.set({ ip: cfg.ip, port: cfg.port });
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

let windowId = null;
$("openPanel").addEventListener("click", async () => {
  try {
    await chrome.sidePanel.open({ windowId });
    window.close();
  } catch (e) {
    setStatus("bad", "Couldn't open side panel");
  }
});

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
  const saved = await chrome.storage.local.get(["ip", "port"]);
  cfg.ip = saved.ip || "";
  cfg.port = saved.port || "80";
  $("ip").value = cfg.ip;
  $("port").value = cfg.port;
  if (!cfg.ip) { showSettings(true); setStatus("", "Enter your player's IP"); return; }
  const ok = await chrome.permissions.contains({ origins: [originPattern(cfg.ip)] });
  if (!ok) { showSettings(true); setStatus("bad", "Click Save to allow access to the player"); return; }
  call({ cmd: "status" }, true);
})();
