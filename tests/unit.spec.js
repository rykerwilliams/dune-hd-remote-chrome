// Small pure functions, run inside the real popup page.
import { test, expect, openPopup, setup } from "./helpers/popup.js";

test.beforeEach(async ({ page }) => {
  await openPopup(page, setup());
});

test("isLocalHost allows home-network addresses only", async ({ page }) => {
  const cases = {
    "10.0.69.11": true, "192.168.1.50": true, "172.16.0.1": true, "172.31.255.1": true,
    "169.254.1.1": true, "dune": true, "dune.local": true, "tv.lan": true, "box.home.arpa": true,
    "8.8.8.8": false, "172.32.0.1": false, "192.169.1.1": false, "1.10.0.1": false,
    "example.com": false, "evil.local.com": false, "10.0.0.300": false, "": false,
    "10.0.0.1.evil.com": false, "localhost.example": false,
  };
  const results = await page.evaluate(c => Object.fromEntries(Object.keys(c).map(h => [h, isLocalHost(h)])), cases);
  expect(results).toEqual(cases);
});

test("irCode reverses the Dune remote's NEC bytes", async ({ page }) => {
  // From Dune's docs: RIGHT is "00 BF 18 E7" on the remote -> "E718BF00" over IP.
  expect(await page.evaluate(() => irCode(DUNE_KEYS.RIGHT))).toBe("E718BF00");
  expect(await page.evaluate(() => irCode(DUNE_KEYS.POWER))).toBe("BC43BF00");
});

test("zQuery sends Zidoo paths encoded exactly once", async ({ page }) => {
  const r = await page.evaluate(() => ({
    preEncoded: zQuery({ path: "%2Fmnt%2Fnfs%2F10.0.69.33%23kids", type: "0" }),
    plain: zQuery({ path: "/mnt/nfs/10.0.69.33#kids", type: "0" }),
    spaces: zQuery({ path: "smb://nas/Movies/Dune Part Two.mkv" }),
    percentInName: zQuery({ path: "/mnt/100% Hits" }),
  }));
  expect(r.preEncoded).toBe("?path=%2Fmnt%2Fnfs%2F10.0.69.33%23kids&type=0");
  expect(r.plain).toBe(r.preEncoded);
  expect(r.spaces).toBe("?path=smb%3A%2F%2Fnas%2FMovies%2FDune%20Part%20Two.mkv");
  // A literal % that isn't an escape is kept, not lost.
  expect(r.percentInName).toBe("?path=%2Fmnt%2F100%25%20Hits");
});

test("zQuery sends the Zidoo's own encoded paths back untouched, and keeps a real + in plain paths", async ({ page }) => {
  const r = await page.evaluate(() => ({
    // Exactly as the Zidoo listed this folder.
    plusSpaces: zQuery({ path: "%2Fmnt%2Fnfs%2F10.0.69.33%23kids%2Fmovies%2F8-Bit+Christmas+%5B2021%5D" }),
    encodedPlus: zQuery({ path: "%2Fmnt%2Fmovies%2FRomeo%2BJuliet.mkv" }),
    plainPlus: zQuery({ path: "/mnt/movies/Romeo+Juliet.mkv" }),
  }));
  expect(r.plusSpaces).toBe("?path=%2Fmnt%2Fnfs%2F10.0.69.33%23kids%2Fmovies%2F8-Bit+Christmas+%5B2021%5D");
  expect(r.encodedPlus).toBe("?path=%2Fmnt%2Fmovies%2FRomeo%2BJuliet.mkv");
  expect(r.plainPlus).toBe(r.encodedPlus);
});

test("zName repairs garbled names from the path and leaves good ones alone", async ({ page }) => {
  expect(await page.evaluate(() => [
    zName({ name: "Â¡Three Amigos! [1986]", path: "%2Fmnt%2Fnfs%2F10.0.69.33%23kids%2Fmovies%2F%C2%A1Three+Amigos%21+%5B1986%5D" }),
    zName({ name: "WALLÂ·E [2008]", path: "%2Fmnt%2Fnfs%2F10.0.69.33%23kids%2Fmovies%2FWALL%C2%B7E+%5B2008%5D" }),
    zName({ name: "kids", path: "%2Fmnt%2Fnfs%2F10.0.69.33%23kids" }),
    zName({ name: "Movies", path: "smb://nas/Movies" }),
  ])).toEqual(["¡Three Amigos! [1986]", "WALL·E [2008]", "kids", "Movies"]);
});

test("fmtTime formats playback times", async ({ page }) => {
  expect(await page.evaluate(() => [0, 59, 941, 2715, 3661, -5, NaN].map(fmtTime)))
    .toEqual(["0:00", "0:59", "15:41", "45:15", "1:01:01", "0:00", "0:00"]);
});

test("cleanIp strips scheme, port and path", async ({ page }) => {
  expect(await page.evaluate(() => [
    cleanIp(" http://10.0.69.11:80/cgi-bin "), cleanIp("10.0.69.217:9529"), cleanIp("dune.local"),
  ])).toEqual(["10.0.69.11", "10.0.69.217", "dune.local"]);
});
