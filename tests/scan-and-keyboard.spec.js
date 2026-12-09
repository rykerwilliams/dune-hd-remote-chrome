import {
  test, expect, openPopup, setup, items, waitForRequest, duneDevice, zidooDevice, PLAYERS,
} from "./helpers/popup.js";

test.describe("Find players on my network", () => {
  test("lists Zidoos first, marks players already added, fills the form", async ({ page }) => {
    await openPopup(page, setup({
      players: [PLAYERS.dune],
      devices: {
        "10.0.69.1": { kind: "web" },                 // router
        "10.0.69.11": duneDevice(),                    // already added
        "10.0.69.247": duneDevice({ playing: false }),
        "10.0.69.217:9529": zidooDevice(),
      },
    }));
    await page.click("#gear");
    await page.click("#scan");
    await expect(page.locator("#scanMsg")).toHaveText("Found 4 devices on 10.0.69.x. Click one to fill in the form.", { timeout: 20000 });
    const found = page.locator("#scanList li button");
    await expect(found).toHaveText([
      "🎬 Zidoo player — 10.0.69.217",
      "🌐 Web device (could be a Dune) — 10.0.69.1",
      "🌐 Web device (could be a Dune) — 10.0.69.11 · already added",
      "🌐 Web device (could be a Dune) — 10.0.69.247",
    ]);
    await expect(found.nth(2)).toBeDisabled();
    await found.first().click();
    await expect(page.locator("#ptype")).toHaveValue("zidoo");
    await expect(page.locator("#ip")).toHaveValue("10.0.69.217");
    await expect(page.locator("#port")).toHaveValue("9529");
  });

  test("only checks the home network", async ({ page }) => {
    await openPopup(page, setup({ players: [PLAYERS.dune] }));
    await page.click("#gear");
    await page.click("#scan");
    await expect(page.locator("#scanMsg")).toContainText("10.0.69.x", { timeout: 20000 });
    const hosts = await page.evaluate(() => [...new Set(window.__test.requests.filter(r => r.noCors).map(r => r.host.split(":")[0]))]);
    expect(hosts.length).toBe(254);
    expect(hosts.every(h => h.startsWith("10.0.69."))).toBe(true);
  });
});

test.describe("Keyboard", () => {
  test("arrow keys and Enter drive the remote", async ({ page }) => {
    const p = await openPopup(page);
    await expect(page.locator("#state")).toHaveText("Playing file");
    await page.keyboard.press("ArrowUp");
    expect((await waitForRequest(page, "ir_code")).params.ir_code).toBe("EA15BF00");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await p.last("ir_code")).params.ir_code).toBe("EB14BF00");
  });

  test("typing in a text box doesn't press remote buttons", async ({ page }) => {
    const p = await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await page.fill("#navFilter", "");
    await page.locator("#navFilter").pressSequentially("mash 5");
    expect(await p.requests("ir_code")).toEqual([]);
  });

  test("Enter on a focused Navigator item opens it instead of pressing OK", async ({ page }) => {
    const p = await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await expect(items(page)).toHaveCount(25);
    await items(page).nth(1).locator("button").focus();
    await page.keyboard.press("Enter");
    await waitForRequest(page, "ui_action_enter");
    expect(await p.requests("ir_code")).toEqual([]);
  });

  test("Backspace goes back in the Navigator", async ({ page }) => {
    await openPopup(page, setup({ devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await page.click("#tabNav");
    await expect(items(page)).toHaveCount(25);
    await page.locator("body").press("Backspace");
    await waitForRequest(page, "ui_action_return");
  });
});

test.describe("Layouts", () => {
  test("side panel and tab hide the open-elsewhere buttons", async ({ page }) => {
    await openPopup(page, setup(), { file: "panel.html" });
    await expect(page.locator("#openPanel")).toBeHidden();
    await expect(page.locator("#openTab")).toBeHidden();
  });

  test("remembers the Navigator tab", async ({ page }) => {
    await openPopup(page, setup({ store: { tab: "nav" }, devices: { "10.0.69.11": duneDevice({ playing: false }) } }));
    await expect(page.locator("#nav")).toBeVisible();
    await expect(items(page)).toHaveCount(25);
  });
});

test.describe("Side panel", () => {
  test("Chrome opens its side panel", async ({ page }) => {
    await openPopup(page);
    await page.click("#openPanel");
    await expect.poll(() => page.evaluate(() => window.__test.panelOpened)).toBe("chrome");
    expect(await page.evaluate(() => window.__test.closed)).toBe(true);
  });

  test("Firefox opens its sidebar", async ({ page }) => {
    await openPopup(page, setup({ browser: "firefox" }));
    await page.click("#openPanel");
    await expect.poll(() => page.evaluate(() => window.__test.panelOpened)).toBe("firefox");
    expect(await page.evaluate(() => window.__test.closed)).toBe(true);
  });

  test("the button is hidden where neither exists", async ({ page }) => {
    await openPopup(page, setup({ browser: "other" }));
    await expect(page.locator("#state")).toHaveText("Playing file");
    await expect(page.locator("#openPanel")).toBeHidden();
  });
});
