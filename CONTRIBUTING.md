# Contributing

Thanks for helping! Bug reports from real players are the most useful thing you can send — please use the issue form and include your player's model and firmware.

## Project layout

| Path | What it is |
|------|------------|
| `manifest.json`, `popup.html`, `panel.html`, `popup.css`, `popup.js`, `icons/` | The extension itself (no build step) |
| `tests/` | Playwright tests |
| `tests/helpers/fake-browser.js` | Fakes the `chrome.*` APIs and simulates Dune HD and Zidoo players on a pretend network |
| `tests/data/` | Real responses captured from players (serial numbers removed) |
| `scripts/build.mjs`, `scripts/manifests.mjs` | Build the Chrome and Firefox packages; the Firefox manifest is generated from `manifest.json` |
| `store-assets/` (made by `scripts/screenshots.mjs`), `CHROMEWEBSTORE.md`, `FIREFOX-ADDONS.md`, `PRIVACY.md` | Store listings for Chrome and Firefox |

`panel.html` must stay identical to `popup.html` apart from `<body class="panel">` — a test checks this.

## Running the checks

Requires Node.js 22+.

```bash
npm install
npx playwright install chromium firefox   # once; or set CHROME_PATH to an installed Chrome
npm run check                              # lint + all tests in Chrome and Firefox
```

Other commands:

```bash
npm run lint          # ESLint only
npm test              # Playwright tests only (Chrome and Firefox)
npm run test:chrome   # Chrome only
npx playwright test --ui   # interactive test runner
npm run build         # dist/home-theater-remote-{chrome,firefox}-v<version>.zip, plus unpacked copies
npm run lint:firefox  # build, then Mozilla's web-ext lint on the Firefox package
```

## Testing against a real player

**Chrome:** load the repo folder with **Load unpacked** in `chrome://extensions` (Chrome ignores the non-extension files), then click reload on the extension's card after each change.

**Firefox:** run `npm run build`, then in `about:debugging#/runtime/this-firefox` click **Load Temporary Add-on…** and pick `dist/firefox/manifest.json`. Rebuild and click **Reload** after each change. (Or `npx web-ext run --source-dir dist/firefox`.)

To add a test for a new player behavior, capture the player's real response (paste the API URL into Chrome), save it under `tests/data/` with any serial numbers removed, and serve it from the fake player in `tests/helpers/fake-browser.js` or the presets in `tests/helpers/popup.js`.

## Releasing

1. Bump `version` in `manifest.json` (and `package.json`), add a `CHANGELOG.md` entry, and update the version history in `CHROMEWEBSTORE.md` and `FIREFOX-ADDONS.md`. Tests fail if these disagree.
2. Merge to `main` and wait for CI to pass.
3. Create a release tag `vX.Y.Z` (GitHub → Releases → Draft a new release). The Release workflow runs the checks again and attaches both packages.
4. Upload `home-theater-remote-chrome-vX.Y.Z.zip` in the Chrome Web Store Developer Dashboard, and `home-theater-remote-firefox-vX.Y.Z.zip` in the Firefox Add-on Developer Hub.
