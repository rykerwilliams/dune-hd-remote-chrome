// Zidoo players, using responses captured from a real Z9X Pro where available.
import {
  test, expect, openPopup, setup, zidooDevice, items, waitForRequest, PLAYERS, NFS_MEDIA, MEDIA_FILES, DATA,
} from "./helpers/popup.js";

const zidooOnly = (deviceOpts, extra = {}) => setup({
  players: [PLAYERS.zidoo],
  devices: { "10.0.0.217:9529": zidooDevice(deviceOpts) },
  ...extra,
});

const MOVIE = { status: 1, title: "Oppenheimer (2023)", path: "/mnt/nfs/10.0.0.33#movies/Oppenheimer.mkv", duration: 10800000, currentPosition: 3600000 };

test("remote buttons send Zidoo key names", async ({ page }) => {
  await openPopup(page, zidooOnly());
  await page.click('button[data-k="UP"]');
  expect((await waitForRequest(page, "sendkey")).params.key).toBe("Key.Up");
  await page.click('button[data-k="PLAY"]');
  await expect.poll(async () => (await page.evaluate(() => window.__test.requests.filter(r => r.path.endsWith("sendkey")).at(-1).params.key)))
    .toBe("Key.MediaPlay.Pause");
  await page.click('button[data-cmd="main_screen"]');
  await expect.poll(async () => (await page.evaluate(() => window.__test.requests.filter(r => r.path.endsWith("sendkey")).at(-1).params.key)))
    .toBe("Key.Home");
  const req = await page.evaluate(() => window.__test.requests.find(r => r.path.endsWith("sendkey")));
  expect(req.host).toBe("10.0.0.217:9529");
});

test("buttons a Zidoo doesn't have are greyed out", async ({ page }) => {
  await openPopup(page, zidooOnly());
  for (const k of ["EJECT", "ZOOM", "SLOW", "SETUP", "MODE"]) await expect(page.locator(`button[data-k="${k}"]`)).toBeDisabled();
  for (const k of ["UP", "ENTER", "RETURN", "PLAY", "VOL_UP", "A"]) await expect(page.locator(`button[data-k="${k}"]`)).toBeEnabled();
});

test("now playing and seeking", async ({ page }) => {
  await openPopup(page, zidooOnly({ playing: MOVIE }));
  await expect(page.locator("#state")).toHaveText("Playing");
  await expect(page.locator("#npTitle")).toHaveText("Oppenheimer (2023)");
  await expect(page.locator("#npPos")).toHaveText("1:00:00");
  await expect(page.locator("#npDur")).toHaveText("3:00:00");
  await page.locator("#npSeek").fill("5400");
  await page.locator("#npSeek").dispatchEvent("change");
  const req = await waitForRequest(page, "seekTo");
  expect(req.params.positon).toBe("5400000"); // Zidoo's own spelling
});

test.describe("Navigator", () => {
  test("browses into an NFS share with the paths the Zidoo sends", async ({ page }) => {
    const p = await openPopup(page, zidooOnly());
    await page.click("#tabNav");
    await expect(items(page)).toHaveText(["💽Flash", "🌐SMB", "🌐NFS"]);
    await items(page).filter({ hasText: "NFS" }).locator("button").click();
    await expect(page.locator("#crumbs")).toHaveText("Devices › NFS");
    await items(page).first().locator("button").click();
    await expect(page.locator("#crumbs")).toHaveText("Devices › NFS › 10.0.0.33");
    await items(page).first().locator("button").click();
    await expect(page.locator("#crumbs")).toHaveText("Devices › NFS › 10.0.0.33 › media");
    await expect(items(page)).toHaveText(["📁Cartoons S01", "🎬Metropolis.mkv"]);

    // The Zidoo gave the share's path already encoded; it must go back encoded once, not twice.
    const req = await p.last("getFileList");
    expect(req.params.path).toBe(NFS_MEDIA);
    expect(req.url).toContain("path=%2Fmnt%2Fnfs%2F10.0.0.33%23media");
    expect(req.url).not.toContain("%25");
  });

  test("opens movie folders whose names have spaces (real listing)", async ({ page }) => {
    const MOVIES = `${NFS_MEDIA}/movies`;
    const GENERAL_DIR = `${MOVIES}/The General [1926]`;
    const p = await openPopup(page, zidooOnly({
      files: {
        [`${NFS_MEDIA}|0`]: DATA.zidooNfsMedia,
        [`${MOVIES}|0`]: DATA.zidooNfsMovies,
        [`${GENERAL_DIR}|0`]: { status: 200, filelist: [{ name: "The General (1926).mkv", type: 2, path: "%2Fmnt%2Fnfs%2F10.0.0.33%23media%2Fmovies%2FThe+General+%5B1926%5D%2FThe+General+%281926%29.mkv" }] },
      },
    }));
    await page.click("#tabNav");
    for (const name of ["NFS", "10.0.0.33", "media", "movies"]) {
      await items(page).filter({ hasText: new RegExp(`${name}$`, "u") }).locator("button").click();
      await expect(page.locator("#crumbs")).toContainText(name);
    }
    await expect(items(page)).toHaveText([
      "📁The General [1926]", "📁Charlie's Holiday [1925]", "📁Mom & Pop's Big Day [1950]",
      "📁STAR·LIGHT [1951]", "📁¡Hola Amigos! [1955]",
      "🎬A Holiday Short [360p].mp4", "🎬The.Big.Game.1952.1080p.WEB.H.265.mkv",
    ]);
    await items(page).filter({ hasText: "The General" }).locator("button").click();
    await expect(items(page)).toHaveText(["🎬The General (1926).mkv"]);
    expect((await p.last("getFileList")).params.path).toBe(GENERAL_DIR);
    await items(page).first().locator("button").click();
    const play = await waitForRequest(page, "openFile");
    expect(play.params.path).toBe(`${GENERAL_DIR}/The General (1926).mkv`);
    // Sent exactly as the Zidoo listed it.
    expect(play.url).toContain("path=%2Fmnt%2Fnfs%2F10.0.0.33%23media%2Fmovies%2FThe+General+%5B1926%5D%2FThe+General+%281926%29.mkv&");
  });

  test("clicking a file plays it", async ({ page }) => {
    await openPopup(page, zidooOnly());
    await page.click("#tabNav");
    for (const name of ["NFS", "10.0.0.33", "media"]) {
      await items(page).filter({ hasText: name }).locator("button").click();
      await expect(page.locator("#crumbs")).toContainText(name);
    }
    await items(page).filter({ hasText: "Metropolis.mkv" }).locator("button").click();
    expect((await waitForRequest(page, "openFile")).params.path).toBe(`${NFS_MEDIA}/Metropolis.mkv`);
    await expect(page.locator("#navMsg")).toHaveText("Playing on the TV.");
  });

  test("an NFS folder that comes back empty is retried with the NFS code", async ({ page }) => {
    await openPopup(page, zidooOnly({ files: { [`${NFS_MEDIA}|0`]: { status: 200, filelist: [] }, [`${NFS_MEDIA}|1004`]: MEDIA_FILES } }));
    await page.click("#tabNav");
    for (const name of ["NFS", "10.0.0.33", "media"]) {
      await items(page).filter({ hasText: name }).locator("button").click();
      await expect(page.locator("#crumbs")).toContainText(name);
    }
    await expect(items(page)).toHaveText(["📁Cartoons S01", "🎬Metropolis.mkv"]);
  });

  test("a double-click while a folder loads doesn't open two levels", async ({ page }) => {
    await openPopup(page, zidooOnly({}, { delays: [{ match: "getHost", ms: 400 }] }));
    await page.click("#tabNav");
    const nfs = items(page).filter({ hasText: "NFS" }).locator("button");
    await nfs.click();
    await nfs.click(); // still on screen while NFS loads
    await expect(items(page)).toHaveText(["🖥️10.0.0.33"]);
    await expect(page.locator("#crumbs")).toHaveText("Devices › NFS");
  });

  test("Back and Top", async ({ page }) => {
    await openPopup(page, zidooOnly());
    await page.click("#tabNav");
    for (const name of ["NFS", "10.0.0.33"]) {
      await items(page).filter({ hasText: name }).locator("button").click();
      await expect(page.locator("#crumbs")).toContainText(name);
    }
    await page.click("#navBack");
    await expect(page.locator("#crumbs")).toHaveText("Devices › NFS");
    await page.click("#navTop");
    await expect(page.locator("#crumbs")).toHaveText("Devices");
    await expect(items(page)).toHaveCount(3);
  });

  test("shows the player's own error message", async ({ page }) => {
    await openPopup(page, zidooOnly({ files: { "10.0.0.33|1004": { status: 804, msg: "Url error" }, "10.0.0.33|0": { status: 804, msg: "Url error" } } }));
    await page.click("#tabNav");
    for (const name of ["NFS", "10.0.0.33"]) await items(page).filter({ hasText: name }).locator("button").click();
    await expect(page.locator("#navMsg")).toContainText("player said: Url error");
  });
});

test("a device that isn't a Zidoo is reported, not shown as connected", async ({ page }) => {
  await openPopup(page, setup({ players: [PLAYERS.zidoo], devices: { "10.0.0.217:9529": { kind: "web" } } }));
  await expect(page.locator("#state")).toContainText("didn't answer like a Zidoo player");
});

test.describe("Navigator follows what's playing", () => {
  const MOVIES = `${NFS_MEDIA}/movies`;
  const FILM_DIR = `${MOVIES}/Nosferatu [1922]`;
  const filmFolder = {
    status: 200,
    filelist: [
      { name: "Nosferatu (1922) - Extras.mkv", type: 2, path: "%2Fmnt%2Fnfs%2F10.0.0.33%23media%2Fmovies%2FNosferatu+%5B1922%5D%2FNosferatu+%281922%29+-+Extras.mkv" },
      { name: "Nosferatu (1922).mkv", type: 2, path: "%2Fmnt%2Fnfs%2F10.0.0.33%23media%2Fmovies%2FNosferatu+%5B1922%5D%2FNosferatu+%281922%29.mkv" },
    ],
  };
  const playingFilm = path => ({ status: 1, title: "Nosferatu", path, duration: 6300000, currentPosition: 600000 });
  const files = { [`${NFS_MEDIA}|0`]: DATA.zidooNfsMedia, [`${MOVIES}|0`]: DATA.zidooNfsMovies, [`${FILM_DIR}|0`]: filmFolder };

  for (const [label, path] of [
    ["a plain path", `${FILM_DIR}/Nosferatu (1922).mkv`],
    ["an encoded path", "%2Fmnt%2Fnfs%2F10.0.0.33%23media%2Fmovies%2FNosferatu+%5B1922%5D%2FNosferatu+%281922%29.mkv"],
  ]) {
    test(`opens at the playing file's folder (${label})`, async ({ page }) => {
      await openPopup(page, zidooOnly({ playing: playingFilm(path), files }));
      await expect(page.locator("#state")).toHaveText("Playing");
      await page.click("#tabNav");
      await expect(page.locator("#crumbs")).toHaveText("Devices › NFS › 10.0.0.33 › media › movies › Nosferatu [1922]");
      await expect(items(page)).toHaveText(["🎬Nosferatu (1922) - Extras.mkv", "▶️Nosferatu (1922).mkv"]);
      await expect(page.locator("#navList button.playing")).toHaveText("▶️Nosferatu (1922).mkv");
      // Back walks up the real folders.
      await page.click("#navBack");
      await expect(page.locator("#crumbs")).toHaveText("Devices › NFS › 10.0.0.33 › media › movies");
      await page.click("#navBack");
      await page.click("#navBack");
      await expect(page.locator("#crumbs")).toHaveText("Devices › NFS › 10.0.0.33");
      await expect(items(page)).toHaveText(["📁media"]);
    });
  }

  test("clicking the Now Playing title shows its folder", async ({ page }) => {
    await openPopup(page, zidooOnly({ playing: playingFilm(`${FILM_DIR}/Nosferatu (1922).mkv`), files }));
    await expect(page.locator("#npTitle")).toHaveClass(/link/);
    await page.click("#npTitle");
    await expect(page.locator("#nav")).toBeVisible();
    await expect(page.locator("#crumbs")).toHaveText("Devices › NFS › 10.0.0.33 › media › movies › Nosferatu [1922]");
  });

  test("with nothing playing it opens where it was", async ({ page }) => {
    await openPopup(page, zidooOnly());
    await page.click("#tabNav");
    await expect(page.locator("#crumbs")).toHaveText("Devices");
  });

  test("a file outside any known storage leaves the Navigator at the top", async ({ page }) => {
    await openPopup(page, zidooOnly({ playing: playingFilm("http://example.local/stream.mkv") }));
    await page.click("#tabNav");
    await expect(page.locator("#crumbs")).toHaveText("Devices");
    await expect(page.locator("#npTitle")).not.toHaveClass(/link/);
  });
});

