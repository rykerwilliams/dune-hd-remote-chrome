// Adding, editing, switching and removing players; permissions; settings migration.
import {
  test, expect, openPopup, setup, items, PLAYERS, origin, duneDevice, zidooDevice,
} from "./helpers/popup.js";

test("upgrades the single-player setting from version 1.1", async ({ page }) => {
  const p = await openPopup(page, setup({ players: [], store: { ip: "10.0.69.11", port: "80" }, granted: ["http://10.0.69.11/*"] }));
  await expect(page.locator("#state")).toHaveText("Playing file");
  const { store } = await p.state();
  expect(store.players).toEqual([{ id: "p1", name: "Dune", ip: "10.0.69.11", port: "80", type: "dune" }]);
  expect(store.ip).toBeUndefined();
});

test("players saved before Zidoo support are treated as Dunes", async ({ page }) => {
  const { type, ...oldDune } = PLAYERS.dune; // eslint-disable-line no-unused-vars
  const p = await openPopup(page, setup({ players: [oldDune] }));
  await expect(page.locator("#state")).toHaveText("Playing file");
  expect((await p.state()).store.players[0].type).toBe("dune");
});

test("first run opens settings", async ({ page }) => {
  await openPopup(page, setup({ players: [] }));
  await expect(page.locator("#settings")).toBeVisible();
  await expect(page.locator("#formTitle")).toHaveText("Add a player");
});

test("adding a player asks Chrome for that address only", async ({ page }) => {
  const p = await openPopup(page, setup({ players: [] }));
  await page.selectOption("#ptype", "zidoo");
  await expect(page.locator("#port")).toHaveValue("9529");
  await page.fill("#name", "Theater");
  await page.fill("#ip", "10.0.69.217");
  await page.click("#save");
  await expect(page.locator("#settings")).toBeHidden();
  await expect(page.locator("#state")).toHaveText("Ready");
  const s = await p.state();
  expect(s.permissionRequests).toEqual(["http://10.0.69.217/*"]);
  expect(s.store.players).toMatchObject([{ name: "Theater", ip: "10.0.69.217", port: "9529", type: "zidoo" }]);
});

test("refuses addresses outside the home network", async ({ page }) => {
  const p = await openPopup(page, setup({ players: [] }));
  await page.fill("#ip", "8.8.8.8");
  await page.click("#save");
  await expect(page.locator("#state")).toContainText("home-network address");
  const s = await p.state();
  expect(s.permissionRequests).toEqual([]);
  expect(s.store.players).toEqual([]);
});

test("explains when access is not allowed", async ({ page }) => {
  await openPopup(page, setup({ players: [], denyPermission: true }));
  await page.fill("#ip", "10.0.69.11");
  await page.click("#save");
  await expect(page.locator("#state")).toHaveText("Access to the player was not allowed");
});

test("changing a player's address drops access to the old one", async ({ page }) => {
  const p = await openPopup(page, setup({
    players: [PLAYERS.dune],
    devices: { "10.0.69.11": duneDevice(), "10.0.69.12": duneDevice() },
  }));
  await page.click("#gear");
  await page.fill("#ip", "10.0.69.12");
  await page.click("#save");
  await expect(page.locator("#settings")).toBeHidden();
  const s = await p.state();
  expect(s.granted).toEqual(["http://10.0.69.12/*"]);
  expect(s.removedPermissions).toEqual(["http://10.0.69.11/*"]);
});

test("removing a player drops its access", async ({ page }) => {
  const p = await openPopup(page, setup({ players: [PLAYERS.dune, PLAYERS.zidoo] }));
  await page.click("#gear");
  await page.click("#remove");
  const s = await p.state();
  expect(s.store.players.map(x => x.id)).toEqual(["z1"]);
  expect(s.removedPermissions).toEqual([origin(PLAYERS.dune)]);
  await expect(page.locator("#player")).toBeHidden(); // only one player left
});

test("switching players sends commands to the new one", async ({ page }) => {
  const p = await openPopup(page, setup({ players: [PLAYERS.dune, PLAYERS.zidoo] }));
  await expect(page.locator("#player")).toBeVisible();
  await page.selectOption("#player", "z1");
  await expect(page.locator("#state")).toHaveText("Theater: Ready");
  await page.click('button[data-k="UP"]');
  await expect.poll(async () => (await p.last("sendkey"))?.host).toBe("10.0.69.217:9529");
  expect((await p.state()).store.currentId).toBe("z1");
});

test("switching players mid-load never shows the old player's folders", async ({ page }) => {
  await openPopup(page, setup({
    players: [PLAYERS.zidoo, PLAYERS.dune],
    devices: { "10.0.69.217:9529": zidooDevice(), "10.0.69.11": duneDevice({ playing: false }) },
    delays: [{ match: "getDevices", ms: 600 }],
  }));
  await page.click("#tabNav");
  await page.selectOption("#player", "d1"); // while the Zidoo's device list is still loading
  await expect(page.locator("#crumbs")).toHaveText("Home › Sources › tv-ended › M-A-S-H › Season 05");
  await page.waitForTimeout(900); // well past the slow Zidoo reply
  await expect(page.locator("#crumbs")).toHaveText("Home › Sources › tv-ended › M-A-S-H › Season 05");
  await expect(items(page)).toHaveCount(25);
});
