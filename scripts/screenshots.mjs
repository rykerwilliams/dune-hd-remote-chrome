// Regenerates the store images (store-assets/) and README images (docs/) from the real popup,
// running against fake players with made-up addresses and a library of public-domain films,
// so no personal names, paths or addresses end up in a published image.
//
//   npm run screenshots          (needs Node 20+ and `npx playwright install chromium`)
//
// Popup captures are rendered at 2x, then placed into 1280x800 / 1400x560 / 440x280 frames.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = (...p) => path.join(ROOT, ...p);
const b64 = f => fs.readFileSync(f).toString("base64");
const FONT = `data:font/woff2;base64,${b64(out("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"))}`;
const ICON = `data:image/png;base64,${b64(out("icons/icon128.png"))}`;
const FONT_CSS = `@font-face { font-family: "InterV"; src: url(${FONT}) format("woff2"); font-weight: 100 900; }`;

// ---------- Fake home network ----------
const DUNE = { id: "d1", name: "Living room", ip: "192.168.1.20", port: "80", type: "dune" };
const ZIDOO = { id: "z1", name: "Theater", ip: "192.168.1.30", port: "9529", type: "zidoo" };
const origin = p => `http://${p.ip}/*`;

const DUNE_FILMS = [
  "Charade (1963).mkv", "Detour (1945).mkv", "His Girl Friday (1940).mkv", "Metropolis (1927).mkv",
  "Night of the Living Dead (1968).mkv", "Nosferatu (1922).mkv", "The General (1926).mkv",
  "The Little Shop of Horrors (1960).mkv", "The Phantom of the Opera (1925).mkv",
];
const duneUi = {
  protocol_version: "6",
  ui_state: {
    version: "1",
    screen: {
      type: "navigator",
      navigator_path: ["Home", "Sources", "Media Server", "Classic Movies"],
      folder_id: "network_folder_id://NF001/Classic Movies",
      items_version: "1",
      items: [
        { type: "regular", id: "Extras", caption: "Extras", icon: "/small_icons/folder.aai" },
        ...DUNE_FILMS.map(f => ({ type: "regular", id: f, caption: f, icon: "/small_icons/video_file.aai" })),
      ],
    },
  },
};
const duneStatus = playing => playing
  ? {
    protocol_version: "6", player_state: "file_playback", playback_state: "playing",
    playback_url: "/tmp/mnt/network/1/Classic Movies/Charade (1963).mkv",
    playback_caption: "Charade (1963).mkv", playback_duration: "6810", playback_position: "2475",
    playback_volume: "80", playback_mute: "0",
  }
  : { protocol_version: "6", player_state: "navigator" };

const NAS = "/mnt/nfs/192.168.1.40#media";
const MOVIES = `${NAS}/Movies`;
const zFile = (name, extra = {}) => ({ name, type: 2, path: `${MOVIES}/${name}`, ...extra });
const zidooDevice = {
  kind: "zidoo",
  devices: { status: 200, devices: [
    { name: "Flash", path: "/storage/emulated/0", type: 1000 },
    { name: "SMB", path: "/tmp/ramfs/mnt/", type: 1005 },
    { name: "NFS", path: "/mnt/nfs/", type: 1004 },
  ] },
  playing: {
    path: `${MOVIES}/Nosferatu (1922).mkv`, title: "Nosferatu (1922)",
    status: 1, currentPosition: 2_268_000, duration: 5_640_000,
  },
  hosts: { "/mnt/nfs/|1004": { status: 200, hosts: [{ name: "192.168.1.40", ip: "192.168.1.40", type: 1004 }] } },
  files: {
    [`${MOVIES}|0`]: { status: 200, filelist: [
      { name: "Extras", type: 0, path: `${MOVIES}/Extras` },
      zFile("Detour (1945).mkv"),
      zFile("His Girl Friday (1940).mkv"),
      { name: "Metropolis (1927)", type: 0, isBDMV: true, path: `${MOVIES}/Metropolis (1927)` },
      zFile("Nosferatu (1922).mkv"),
      zFile("The General (1926).mkv"),
    ] },
  },
};

function config({ players = [DUNE, ZIDOO], current, playing = true, scan = false } = {}) {
  const devices = {
    [DUNE.ip]: { kind: "dune", status: duneStatus(playing), ui: duneUi },
    [`${ZIDOO.ip}:9529`]: zidooDevice,
  };
  if (scan) {
    devices["192.168.1.1"] = { kind: "web" };
    devices["192.168.1.25"] = { kind: "web" };
  }
  return {
    store: { players, currentId: current || players[0].id },
    granted: players.map(origin),
    devices,
  };
}

// ---------- Popup captures ----------
async function popup(browser, cfg, act) {
  const page = await browser.newPage({ viewport: { width: 380, height: 1000 }, deviceScaleFactor: 2 });
  await page.addInitScript(c => { window.__TEST_CONFIG = c; }, cfg);
  await page.addInitScript({ path: out("tests/helpers/fake-browser.js") });
  await page.goto(pathToFileURL(out("popup.html")).href);
  await page.addStyleTag({ content: `${FONT_CSS} body, button, input, select, summary { font-family: "InterV", sans-serif !important; }` });
  await page.waitForFunction(() => document.getElementById("state").textContent !== "Not connected");
  await act(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const png = await page.locator("body").screenshot({ animations: "disabled" });
  await page.close();
  return png;
}

const nav = async (page, crumbs) => {
  await page.click("#tabNav");
  await page.waitForFunction(c => document.getElementById("crumbs").textContent.endsWith(c), crumbs);
  await page.locator("#navList li").first().waitFor();
  await page.locator("#navList").evaluate(el => { el.scrollTop = 0; });
};

async function captures(browser) {
  const remote = await popup(browser, config(), async p => {
    await p.locator("#np:not(.hidden)").waitFor();
  });
  const remoteMore = await popup(browser, config({ players: [DUNE], playing: false }), async p => {
    await p.click("summary");
  });
  const duneNav = await popup(browser, config({ playing: false }), p => nav(p, "Classic Movies"));
  const zidooNav = await popup(browser, config({ current: ZIDOO.id }), async p => {
    await p.locator("#np:not(.hidden)").waitFor();
    await nav(p, "Movies");
    await p.locator("#navList button.playing").waitFor();
    await p.locator("#navList").evaluate(el => { el.scrollTop = 0; });
  });
  const setup = await popup(browser, config({ scan: true }), async p => {
    await p.click("#gear");
    await p.click("#addNew");
    await p.click("#scan");
    const pick = p.locator("#scanList button", { hasText: "192.168.1.25" });
    await pick.waitFor();
    await pick.click();
    await p.waitForFunction(() => document.activeElement?.id === "name");
  });
  return { remote, remoteMore, duneNav, zidooNav, setup };
}

// ---------- Frames ----------
const png = buf => `data:image/png;base64,${buf.toString("base64")}`;
const FRAME_CSS = `
  ${FONT_CSS}
  * { box-sizing: border-box; margin: 0; }
  body { font-family: "InterV", sans-serif; color: #e9ecf0; overflow: hidden; position: relative;
    background: radial-gradient(900px 520px at 18% -10%, rgba(56, 82, 128, .55), transparent 70%), linear-gradient(180deg, #121722, #0d1016); }
  .o { color: #ff9900; }
  h1 { font-weight: 800; letter-spacing: -0.02em; line-height: 1.12; }
  .sub { color: #a7afba; line-height: 1.45; }
  .card { position: absolute; overflow: hidden; background: #14181f; border: 1px solid #2b3340; border-radius: 20px;
    box-shadow: 0 30px 80px rgba(0, 0, 0, .55), 0 0 0 1px rgba(255, 255, 255, .02); }
  .card img { display: block; }
  .icon { width: 72px; height: 72px; }
  .icon img { width: 100%; height: 100%; }
  .cap { position: absolute; color: #8e97a3; font-size: 15px; text-align: center; }
  ul { padding-left: 24px; } li { margin: 6px 0; }
`;
// A popup capture scaled to the card's width; the card crops it at its height.
const card = (img, { x, y, w, h, extra = "" }) =>
  `<div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}"><img src="${png(img)}" style="width:100%"></div>`;

function frames(c, browserName) {
  const shot1 = `
    <div style="position:absolute;left:90px;top:197px;width:700px">
      <div class="icon"><img src="${ICON}"></div>
      <h1 style="font-size:60px;margin-top:30px">One remote for your<br><span class="o">home theater</span> players</h1>
      <p class="sub" style="font-size:23px;margin-top:26px">Control Dune HD and Zidoo media players from ${browserName} — arrows, playback, volume, color keys and more, over your home network.</p>
      <p style="font-size:15px;color:#717a86;margin-top:34px">Unofficial · not affiliated with Dune HD or Zidoo</p>
    </div>
    ${card(c.remote, { x: 860, y: 50, w: 330, h: 700 })}`;
  const shot2 = `
    <div style="position:absolute;left:90px;top:62px">
      <h1 style="font-size:52px">Browse and play <span class="o">from ${browserName}</span></h1>
      <p class="sub" style="font-size:22px;margin-top:14px">Open folders, start a movie, and jump anywhere in it with the seek bar.</p>
    </div>
    ${card(c.duneNav, { x: 195, y: 197, w: 420, h: 548 })}
    ${card(c.zidooNav, { x: 665, y: 197, w: 420, h: 548 })}
    <div class="cap" style="left:195px;top:760px;width:420px">Dune HD: mirrors the file browser on your TV</div>
    <div class="cap" style="left:665px;top:760px;width:420px">Zidoo: opens at the movie that's playing</div>`;
  const shot3 = `
    ${card(c.setup, { x: 90, y: 58, w: 400, h: 684 })}
    <div style="position:absolute;left:560px;top:262px;width:660px">
      <h1 style="font-size:50px">Set up in <span class="o">seconds</span>.<br>Private by design.</h1>
      <ul class="sub" style="font-size:22px;margin-top:30px;color:#c5ccd5">
        <li>Find players on your network with one click</li>
        <li>Name each player and switch from a dropdown</li>
        <li>Only talks to devices on your home network</li>
        <li>No accounts, no tracking, nothing sent anywhere else</li>
      </ul>
    </div>`;
  const marquee = `
    <div style="position:absolute;left:90px;top:124px;width:640px">
      <div class="icon" style="width:70px;height:70px"><img src="${ICON}"></div>
      <h1 style="font-size:66px;margin-top:22px;line-height:1.05">Home Theater<br><span class="o">Remote</span></h1>
      <p class="sub" style="font-size:23px;margin-top:24px">Remote, file browser and seek bar for Dune HD and Zidoo players — right in ${browserName}.</p>
    </div>
    ${card(c.duneNav, { x: 770, y: 70, w: 300, h: 520 })}
    ${card(c.remote, { x: 1100, y: 40, w: 250, h: 560 })}`;
  const small = `
    <div style="position:absolute;left:32px;top:54px;width:250px">
      <div class="icon" style="width:52px;height:52px"><img src="${ICON}"></div>
      <h1 style="font-size:35px;margin-top:16px;line-height:1.08">Home Theater<br><span class="o">Remote</span></h1>
      <p class="sub" style="font-size:14.5px;margin-top:12px">For Dune HD &amp; Zidoo players</p>
    </div>
    ${card(c.remote, { x: 286, y: 48, w: 250, h: 300, extra: "transform:rotate(-7deg);transform-origin:0 0;border-radius:16px" })}`;
  return { shot1, shot2, shot3, marquee, small };
}

async function render(browser, html, w, h, file) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(`<!DOCTYPE html><meta charset="utf-8"><style>${FRAME_CSS}</style><body style="width:${w}px;height:${h}px">${html}</body>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
  console.log("wrote", path.relative(ROOT, file));
}

const browser = await chromium.launch();
try {
  const c = await captures(browser);
  for (const [name, buf] of [["remote", c.remote], ["remote-more", c.remoteMore], ["navigator", c.duneNav], ["zidoo-navigator", c.zidooNav]]) {
    fs.writeFileSync(out("docs", `${name}.png`), buf);
    console.log("wrote", `docs/${name}.png`);
  }
  const chrome = frames(c, "Chrome");
  await render(browser, chrome.shot1, 1280, 800, out("store-assets/screenshot-1-remote.png"));
  await render(browser, chrome.shot2, 1280, 800, out("store-assets/screenshot-2-navigator.png"));
  await render(browser, chrome.shot3, 1280, 800, out("store-assets/screenshot-3-setup.png"));
  await render(browser, chrome.marquee, 1400, 560, out("store-assets/promo-marquee-1400x560.png"));
  await render(browser, chrome.small, 440, 280, out("store-assets/promo-small-440x280.png"));
  // Firefox's listing gets the same screenshots, worded for Firefox (AMO has no promo tiles).
  const ff = frames(c, "Firefox");
  fs.mkdirSync(out("store-assets/firefox"), { recursive: true });
  await render(browser, ff.shot1, 1280, 800, out("store-assets/firefox/screenshot-1-remote.png"));
  await render(browser, ff.shot2, 1280, 800, out("store-assets/firefox/screenshot-2-navigator.png"));
  await render(browser, ff.shot3, 1280, 800, out("store-assets/firefox/screenshot-3-setup.png"));
} finally {
  await browser.close();
}
