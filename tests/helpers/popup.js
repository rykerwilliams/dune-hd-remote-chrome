// Test helpers: open the extension's popup with fake chrome APIs and fake players.
import { test as base, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, "tests/data", f), "utf8"));

// Responses captured from a Dune HD SmartBox 4K Plus II and a Zidoo Z9X Pro, with the
// structure and encoding kept exactly and serial numbers, addresses, folder and file names
// replaced by made-up ones.
export const DATA = {
  duneUiNavigator: readJson("dune-ui-state-navigator.json"),
  duneStatusPlaying: readJson("dune-status-playing.json"),
  zidooDevices: readJson("zidoo-devices.json"),
  zidooNfsShares: readJson("zidoo-nfs-shares.json"),
  zidooNfsMedia: readJson("zidoo-nfs-media.json"),
  zidooNfsMovies: readJson("zidoo-nfs-movies.json"),
};

export const PLAYERS = {
  dune: { id: "d1", name: "Living room", ip: "10.0.0.11", port: "80", type: "dune" },
  dune2: { id: "d2", name: "Basement", ip: "10.0.0.247", port: "80", type: "dune" },
  zidoo: { id: "z1", name: "Theater", ip: "10.0.0.217", port: "9529", type: "zidoo" },
};

export const origin = p => `http://${p.ip}/*`;

export function duneDevice({ playing = true, ui = DATA.duneUiNavigator } = {}) {
  return {
    kind: "dune",
    status: playing ? DATA.duneStatusPlaying : { protocol_version: "6", player_state: "navigator" },
    ui,
  };
}

export const NFS_MEDIA = "/mnt/nfs/10.0.0.33#media";
export const MEDIA_FILES = {
  status: 200,
  filelist: [
    { name: "Cartoons S01", type: 0, path: `${NFS_MEDIA}/Cartoons S01` },
    { name: "Metropolis.mkv", type: 2, path: `${NFS_MEDIA}/Metropolis.mkv` },
  ],
};

export function zidooDevice({ playing = null, files = {}, hosts = {} } = {}) {
  return {
    kind: "zidoo",
    devices: DATA.zidooDevices,
    playing,
    hosts: {
      "/mnt/nfs/|1004": { status: 200, hosts: [{ name: "10.0.0.33", ip: "10.0.0.33", type: 1004 }] },
      ...hosts,
    },
    files: {
      "10.0.0.33|1004": DATA.zidooNfsShares,
      [`${NFS_MEDIA}|0`]: MEDIA_FILES,
      ...files,
    },
  };
}

// Build a test config: saved players, which one is selected, and the fake network.
export function setup({ players = [PLAYERS.dune], current, devices, granted, store = {}, ...rest } = {}) {
  return {
    store: { players, currentId: current || players[0]?.id, ...store },
    granted: granted || players.map(origin),
    devices: devices || {
      "10.0.0.11": duneDevice(),
      "10.0.0.247": duneDevice({ playing: false }),
      "10.0.0.217:9529": zidooDevice(),
    },
    ...rest,
  };
}

// `pageErrors` fails any test where the page throws an uncaught error.
export const test = base.extend({
  pageErrors: [async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await use(errors);
    expect(errors, "uncaught errors in the popup").toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function openPopup(page, config = setup(), { file = "popup.html", query = "" } = {}) {
  await page.addInitScript(c => { window.__TEST_CONFIG = c; }, config);
  await page.addInitScript({ path: path.join(ROOT, "tests/helpers/fake-browser.js") });
  await page.goto(pathToFileURL(path.join(ROOT, file)).href + query);
  return {
    /** Requests the popup sent, optionally only those whose URL contains `match`. */
    requests: match => page.evaluate(m => window.__test.requests.filter(r => !m || r.url.includes(m)), match),
    /** The most recent request whose URL contains `match`. */
    last: match => page.evaluate(m => window.__test.requests.filter(r => r.url.includes(m)).at(-1) || null, match),
    /** chrome.storage and permission state. */
    state: () => page.evaluate(() => ({
      store: window.__test.store,
      granted: [...window.__test.granted],
      permissionRequests: window.__test.permissionRequests,
      removedPermissions: window.__test.removedPermissions,
    })),
  };
}

/** Wait until a request whose URL contains `match` has been sent, and return the latest one. */
export async function waitForRequest(page, match) {
  await expect.poll(
    () => page.evaluate(m => window.__test.requests.some(r => r.url.includes(m)), match),
    { message: `expected a request matching ${match}` },
  ).toBe(true);
  return page.evaluate(m => window.__test.requests.filter(r => r.url.includes(m)).at(-1), match);
}

export const items = page => page.locator("#navList li");
