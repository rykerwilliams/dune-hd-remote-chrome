# Contributing

Thanks for helping! Bug reports from real players are the most useful thing you can send — please use the issue form and include your player's model and firmware.

## Project layout

| Path | What it is |
|------|------------|
| `manifest.json`, `popup.html`, `panel.html`, `popup.css`, `popup.js`, `icons/` | The extension itself (no build step) |
| `tests/` | Playwright tests |
| `tests/helpers/fake-browser.js` | Fakes the `chrome.*` APIs and simulates Dune HD and Zidoo players on a pretend network |
| `tests/data/` | Real responses captured from players (serial numbers removed) |
| `scripts/build-zip.mjs` | Builds the ZIP that's uploaded to the Chrome Web Store |
| `store-assets/`, `CHROMEWEBSTORE.md`, `PRIVACY.md` | Chrome Web Store listing |

`panel.html` must stay identical to `popup.html` apart from `<body class="panel">` — a test checks this.

## Running the checks

Requires Node.js 22+.

```bash
npm install
npx playwright install chromium   # once; or set CHROME_PATH to an installed Chrome
npm run check                      # lint + all tests
```

Other commands:

```bash
npm run lint          # ESLint only
npm test              # Playwright tests only
npx playwright test --ui   # interactive test runner
npm run build         # dist/home-theater-remote-v<version>.zip
```

## Testing against a real player

Load the repo folder with **Load unpacked** in `chrome://extensions` (Chrome ignores the non-extension files), then click reload on the extension's card after each change.

To add a test for a new player behavior, capture the player's real response (paste the API URL into Chrome), save it under `tests/data/` with any serial numbers removed, and serve it from the fake player in `tests/helpers/fake-browser.js` or the presets in `tests/helpers/popup.js`.

## Releasing

1. Bump `version` in `manifest.json` (and `package.json`), add a `CHANGELOG.md` entry, update the version history in `CHROMEWEBSTORE.md`. Tests fail if these disagree.
2. Merge to `main` and wait for CI to pass.
3. Create a release tag `vX.Y.Z` (GitHub → Releases → Draft a new release). The Release workflow runs the checks again and attaches the extension ZIP.
4. Upload that ZIP in the Chrome Web Store Developer Dashboard.
