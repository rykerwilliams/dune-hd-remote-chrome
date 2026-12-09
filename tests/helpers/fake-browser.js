// Runs inside the page before popup.js (via page.addInitScript).
// Replaces the chrome.* extension APIs and window.fetch with in-memory fakes,
// and simulates Dune HD and Zidoo players on a pretend home network.
//
// Configured by window.__TEST_CONFIG (set by tests/helpers/popup.js):
//   store:   initial chrome.storage.local contents
//   granted: host-permission origins already granted, e.g. ["http://10.0.69.11/*"]
//   denyPermission: if true, chrome.permissions.request() returns false
//   devices: { "<host[:port]>": device } — see dune()/zidoo() below; kind "web" is any other web server
//   delays:  [{ match: "<substring of URL>", ms }] — slow down matching requests
//   browser: "firefox" | "other" — which side-panel API exists (default: Chrome's)
//
// Everything the page does is recorded on window.__test for assertions.
(() => {
  const cfg = window.__TEST_CONFIG || {};
  const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const store = clone(cfg.store) || {};
  const granted = new Set(cfg.granted || []);
  const t = (window.__test = { store, granted, requests: [], permissionRequests: [], removedPermissions: [] });

  window.chrome = {
    storage: {
      local: {
        async get(keys) {
          const out = {};
          for (const k of [].concat(keys)) if (k in store) out[k] = clone(store[k]);
          return out;
        },
        async set(obj) { Object.assign(store, clone(obj)); },
        async remove(keys) { for (const k of [].concat(keys)) delete store[k]; },
      },
    },
    permissions: {
      async contains({ origins }) { return origins.every(o => granted.has(o)); },
      async request({ origins }) {
        t.permissionRequests.push(...origins);
        if (cfg.denyPermission) return false;
        origins.forEach(o => granted.add(o));
        return true;
      },
      async remove({ origins }) {
        origins.forEach(o => { granted.delete(o); t.removedPermissions.push(o); });
        return true;
      },
    },
    windows: { async getCurrent() { return { id: 1 }; } },
    sidePanel: { async open() { t.panelOpened = "chrome"; } },
    tabs: { create() {} },
    runtime: { getURL: p => p },
  };

  // browser: "firefox" removes Chrome's side panel and adds Firefox's sidebar;
  // browser: "other" has neither (e.g. a Chromium browser without the side panel API).
  if (cfg.browser === "firefox" || cfg.browser === "other") delete window.chrome.sidePanel;
  if (cfg.browser === "firefox") {
    window.browser = { sidebarAction: { async open() { t.panelOpened = "firefox"; } } };
  }

  // The popup closes itself after opening the side panel. Firefox really closes a test
  // page on window.close(), so record it instead.
  window.close = () => { t.closed = true; };

  const devices = cfg.devices || {};
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const json = obj => new Response(JSON.stringify(obj), { headers: { "content-type": "application/json" } });
  const esc = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const xml = obj => new Response(
    '<?xml version="1.0" ?><command_result>' +
    Object.entries(obj).map(([k, v]) => `<param name="${k}" value="${esc(v)}"/>`).join("") +
    "</command_result>",
    { headers: { "content-type": "text/xml" } },
  );

  // Dune HD IP Control: http://<ip>[:port]/cgi-bin/do?cmd=...
  //   device: { kind: "dune", status: {...status params}, ui: <ui_state JSON> | null (old firmware) }
  function dune(dev, url) {
    if (url.pathname !== "/cgi-bin/do") return new Response("Not found", { status: 404 });
    const cmd = url.searchParams.get("cmd");
    if (cmd === "ui_state") {
      return dev.ui ? json(dev.ui) : xml({ command_status: "failed", error_kind: "unknown_command" });
    }
    if (cmd === "status") return xml({ command_status: "ok", ...dev.status });
    if (["ir_code", "main_screen", "standby", "set_playback_state",
      "ui_action_enter", "ui_action_return", "ui_action_popup_menu"].includes(cmd)) {
      return xml({ command_status: "ok", ...dev.status });
    }
    return xml({ command_status: "failed", error_kind: "unknown_command" });
  }

  // Zidoo HTTP API on port 9529.
  //   device: { kind: "zidoo", devices: <getDevices JSON>, playing: <video object> | null,
  //             hosts: { "<path>|<type>": <getHost JSON> }, files: { "<path>|<type>": <getFileList JSON> } }
  // Paths are matched after URL decoding, exactly as a real server would see them.
  function zidoo(dev, url) {
    const q = url.searchParams;
    const key = `${q.get("path")}|${q.get("type")}`;
    switch (url.pathname) {
      case "/ZidooControlCenter/RemoteControl/sendkey": return json({ status: 200 });
      case "/ZidooVideoPlay/getPlayStatus": return json(dev.playing ? { status: 200, video: dev.playing } : { status: 806 });
      case "/ZidooVideoPlay/seekTo": return json({ status: 200 });
      case "/ZidooFileControl/getDevices": return json(dev.devices);
      case "/ZidooFileControl/getHost": return json((dev.hosts || {})[key] || { status: 200, hosts: [] });
      case "/ZidooFileControl/getFileList": return json((dev.files || {})[key] || { status: 200, filelist: [] });
      case "/ZidooFileControl/openFile": return json({ status: 200 });
      default: return json({ status: 404, msg: "Unknown" });
    }
  }

  window.fetch = async (input, opts = {}) => {
    const url = new URL(String(input));
    t.requests.push({
      url: url.href,
      host: url.host,
      path: url.pathname,
      params: Object.fromEntries(url.searchParams),
      noCors: opts.mode === "no-cors",
    });
    const delay = (cfg.delays || []).find(d => url.href.includes(d.match));
    if (delay) await sleep(delay.ms);
    const dev = devices[url.host];
    if (!dev) { await sleep(2); throw new TypeError("Failed to fetch"); }
    if (opts.mode === "no-cors") return new Response("");
    if (dev.kind === "web") return new Response("<html><title>Router</title></html>", { headers: { "content-type": "text/html" } });
    if (dev.kind === "dune") return dune(dev, url);
    if (dev.kind === "zidoo") return zidoo(dev, url);
    throw new TypeError("Failed to fetch");
  };
})();
