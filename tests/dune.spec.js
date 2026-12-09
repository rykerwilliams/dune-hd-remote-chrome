// Dune HD players, using responses captured from a real SmartBox 4K Plus II.
import { test, expect, openPopup, setup, duneDevice, items, waitForRequest, PLAYERS } from "./helpers/popup.js";

test("shows the player's state and what's playing", async ({ page }) => {
  await openPopup(page);
  await expect(page.locator("#state")).toHaveText("Playing file");
  await expect(page.locator("#np")).toBeVisible();
  await expect(page.locator("#npTitle")).toContainText("MASH.S05E01.Bug.Out");
  await expect(page.locator("#npPos")).toHaveText("15:41");
  await expect(page.locator("#npDur")).toHaveText("45:15");
});

test("remote buttons send the right commands", async ({ page }) => {
  const p = await openPopup(page);
  await page.click('button[data-k="RIGHT"]');
  expect((await waitForRequest(page, "ir_code")).params.ir_code).toBe("E718BF00");
  await page.click('button[data-k="ENTER"]');
  await expect.poll(async () => (await p.last("ir_code")).params.ir_code).toBe("EB14BF00");
  await page.click('button[data-cmd="main_screen"]');
  expect((await waitForRequest(page, "cmd=main_screen")).params.cmd).toBe("main_screen");
});

test("every Dune button is enabled", async ({ page }) => {
  await openPopup(page);
  await expect(page.locator("#remote button[data-k]:disabled")).toHaveCount(0);
});

test("dragging the seek bar jumps to that point", async ({ page }) => {
  await openPopup(page);
  await expect(page.locator("#np")).toBeVisible();
  await page.locator("#npSeek").fill("1500");
  await page.locator("#npSeek").dispatchEvent("change");
  const req = await waitForRequest(page, "set_playback_state");
  expect(req.params.position).toBe("1500");
});

test.describe("Navigator", () => {
  test("mirrors the file browser on the TV", async ({ page }) => {
    await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await expect(page.locator("#crumbs")).toHaveText("Home › Sources › tv-ended › M-A-S-H › Season 05");
    await expect(items(page)).toHaveCount(25);
    await expect(items(page).nth(2)).toContainText("Margaret's.Engagement");
  });

  test("click opens an item, right-click opens its menu", async ({ page }) => {
    await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await items(page).nth(2).locator("button").click();
    const enter = await waitForRequest(page, "ui_action_enter");
    expect(enter.params.item_id).toBe(
      "MASH.S05E02.Margaret's.Engagement.1080p.HULU.WEB-DL.10bit.x265.HEVC.DD.2.0.NoLaughTrack-PHOCiS.mkv");
    await items(page).nth(2).locator("button").click({ button: "right" });
    expect((await waitForRequest(page, "ui_action_popup_menu")).params.item_id).toBe(enter.params.item_id);
  });

  test("Back and Top", async ({ page }) => {
    await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await page.click("#navBack");
    expect((await waitForRequest(page, "ui_action_return")).params.count).toBeUndefined();
    await page.click("#navTop");
    await expect.poll(async () => (await page.evaluate(() =>
      window.__test.requests.filter(r => r.params.cmd === "ui_action_return").at(-1).params.count))).toBe("-1");
  });

  test("filter narrows the list", async ({ page }) => {
    await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await expect(items(page)).toHaveCount(25);
    await page.fill("#navFilter", "margaret");
    await expect(items(page)).toHaveCount(3);
    await expect(page.locator("#navMsg")).toHaveText("3 of 25 items match");
  });

  test("explains when the firmware is too old", async ({ page }) => {
    await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false, ui: null }) } }));
    await page.click("#tabNav");
    await expect(page.locator("#navMsg")).toContainText("doesn't support the Navigator");
  });
});

test("a device that isn't a Dune is reported, not shown as connected", async ({ page }) => {
  await openPopup(page, setup({ devices: { "10.0.69.11": { kind: "web" } } }));
  await expect(page.locator("#state")).toContainText("didn't answer like a Dune player");
  await expect(page.locator("#dot")).toHaveClass(/bad/);
});

test("an unreachable player says so", async ({ page }) => {
  await openPopup(page, setup({ devices: {} }));
  await expect(page.locator("#state")).toHaveText(`Can't reach ${PLAYERS.dune.name}`);
});
