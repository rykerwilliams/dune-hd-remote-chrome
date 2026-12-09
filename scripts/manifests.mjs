// One source manifest (manifest.json, which Chrome and "Load unpacked" use) and the
// changes Firefox needs. Used by build.mjs and the tests.
import fs from "node:fs";

export const GECKO_ID = "home-theater-remote@rykerwilliams";

export function readManifest(file = "manifest.json") {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** Firefox: sidebar instead of Chrome's side panel, plus the settings addons.mozilla.org requires. */
export function firefoxManifest(chrome) {
  const m = structuredClone(chrome);
  delete m.side_panel;
  m.permissions = m.permissions.filter(p => p !== "sidePanel");
  m.sidebar_action = {
    default_panel: chrome.side_panel.default_path,
    default_title: chrome.action.default_title,
    default_icon: chrome.action.default_icon,
    open_at_install: false,
  };
  m.browser_specific_settings = {
    gecko: {
      id: GECKO_ID,
      // 140 is the first Firefox that shows data_collection_permissions to users;
      // supporting older versions would need our own consent screen.
      strict_min_version: "140.0",
      data_collection_permissions: { required: ["none"] },
    },
    // Firefox for Android only shows data_collection_permissions from 142.
    gecko_android: { strict_min_version: "142.0" },
  };
  return m;
}
