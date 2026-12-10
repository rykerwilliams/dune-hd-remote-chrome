# Firefox Add-ons (AMO) Listing — Home Theater Remote

> Last Updated: 2026-12-09
>
> Copy-paste source for the addons.mozilla.org Developer Hub. The Firefox package is built from the same code as the Chrome one; only the manifest differs (see `scripts/manifests.mjs`). Keep this file in step with `manifest.json` — a test checks the name and version.

## Package

Upload `home-theater-remote-firefox-vX.Y.Z.zip` from the GitHub release (or `npm run build` → `dist/`).

- **Do not upload the Chrome ZIP** — it has no Firefox ID or sidebar and will fail validation.
- **Source code:** answer **No** to "Do you need to submit source code?". The package contains the original, unminified source exactly as it is in the repository; there is no build step beyond copying files and writing the Firefox manifest.
- **Compatibility:** Firefox for Desktop (140+) and Firefox for Android (142+). The sidebar is desktop-only; on Android the remote opens from the add-ons menu.
- **Lint:** `npm run lint:firefox` runs Mozilla's `web-ext lint`. Expected result: 0 errors. One warning is expected and harmless: "sidePanel.open is not supported" — the shared code calls Chrome's side panel only when it exists and uses `browser.sidebarAction` in Firefox.

## Listing

**Name**

```
Home Theater Remote
```

**Add-on URL (slug)**

```
home-theater-remote
```

**Summary** (max 250 characters)

```
On-screen remote for Dune HD and Zidoo media players on your home network: arrows, playback, volume and color keys, a file browser to start movies, and a seek bar. Talks only to your own players. Unofficial — not affiliated with Dune HD or Zidoo.
```

**Description**

```
Control your Dune HD and Zidoo media players from Firefox: a full on-screen remote, a file browser, and a seek bar, all over your home network.

Features
• Full remote: power, home, arrows and OK, back, info, menus, play/pause, stop, rewind, fast forward, previous/next, volume, mute, color keys, number pad, audio track and subtitles
• Navigator: browse folders and start playback. On a Dune HD player it shows a live copy of the file browser on your TV; on a Zidoo it browses the player's drives and network shares
• Now Playing: see what's playing, elapsed and total time, and drag to jump anywhere in the video
• Multiple players: name each player ("Living room", "Theater") and switch between them
• Find players: scan your home network for players and fill in the setup form in one click
• Keep it open: use it as a popup, in the Firefox sidebar, or in its own tab
• Keyboard shortcuts: arrows, Enter for OK, Backspace for Back, Space for play/pause, + and − for volume

How to use
1. Make sure your computer and your player are on the same home network.
2. Click the toolbar button and choose your player type (Dune HD or Zidoo).
3. Enter the player's IP address, or click "Find players on my network".
4. Click Save & test and allow access to that address when Firefox asks.

What it sends, and where
The add-on sends remote-control commands (button presses, folder requests, seek positions) directly to the media players you add, over your home network. It only accepts private home-network addresses (such as 192.168.x.x or 10.x.x.x) and refuses any other address. "Find players" is only run when you click it; it checks which addresses on your home network answer and shows you the results. Player names and addresses are stored only in your browser. No accounts, no analytics, no tracking, and nothing is sent to the developer or any other server.

Permissions
• Storage — to remember your players.
• Access to your player's address — requested separately for each player you add, so the add-on can send it commands. Nothing is granted at install.

Compatibility
Dune HD players with IP Control (browsing needs firmware from 2019 or later). Zidoo players with the network control API on port 9529, such as the Z9X and Z9X Pro.

This is an independent project and is not affiliated with or endorsed by Dune HD or Zidoo.

Source code, issues and changelog: https://github.com/rykerwilliams/dune-hd-remote-chrome
```

**Categories** (Firefox for Desktop): `Photos, Music & Videos` (if not offered, `Other`)

**Tags:** `remote control`, `media player`, `home theater`, `dune hd`, `zidoo`

**Support website**

```
https://github.com/rykerwilliams/dune-hd-remote-chrome/issues
```

**Support email:** _fill in_

**Homepage**

```
https://github.com/rykerwilliams/dune-hd-remote-chrome
```

**License:** MIT License

**Privacy policy:** AMO asks for the text itself. Paste the contents of [`PRIVACY.md`](PRIVACY.md) (from "What the extension stores" to the end).

## Images

| Asset | Size | File |
|-------|------|------|
| Icon | 128×128 (from the package) | `icons/icon128.png` |
| Screenshot 1 | 1280×800 | `store-assets/firefox/screenshot-1-remote.png` |
| Screenshot 2 | 1280×800 | `store-assets/firefox/screenshot-2-navigator.png` |
| Screenshot 3 | 1280×800 | `store-assets/firefox/screenshot-3-setup.png` |

The Firefox screenshots say "Firefox" where the Chrome ones say "Chrome"; the popup looks the same in both. Captions: "The remote with Now Playing", "Browse and play on Dune HD and Zidoo", "Find players on your network". All images are generated by `npm run screenshots` from fake players and public-domain titles, so they show no real network or library.

## Data collection

The manifest declares `data_collection_permissions: { required: ["none"] }`: the add-on collects no personal data and transmits none to the developer or third parties. Commands go only to the user's own devices on their local network, at addresses the user enters.

## Notes to Reviewer

Paste into "Notes to Reviewer" with each version:

```
This add-on is a remote control for Dune HD and Zidoo network media players. It only works with such a player on the same local network, so most features need hardware a reviewer may not have.

How to check it without a player:
1. Install, click the toolbar button. Settings open with "Add a player".
2. Enter a private address such as 192.168.1.50 and click "Save & test". Firefox asks for access to http://192.168.1.50/* only. With no player there, the status reads "Can't reach Dune 1".
3. Enter a public address such as 8.8.8.8: it is refused without asking for any permission ("Use a home-network address").
4. "Find players on my network" (in settings) checks the 254 addresses of the user's own /24 network, only when clicked, using no-cors requests whose responses are never read; it lists what answered.
5. The sidebar button opens the same remote in the Firefox sidebar.

Network behavior: all requests go to user-entered private (RFC 1918 / link-local) addresses or local hostnames, on ports 80, 11080 (Dune HD) or 9529 (Zidoo). These devices only speak plain HTTP on the local network, which is why the add-on uses http:// to them. No other hosts are contacted; there is no remote code, eval, analytics or bundled third-party library.

Automated tests simulate both kinds of player using responses captured from real devices: tests/helpers/fake-browser.js in the repository (https://github.com/rykerwilliams/dune-hd-remote-chrome). They run in Firefox and Chrome on every commit.
```

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.5.0 | 2026-12-09 | First AMO submission | Draft |

## Review Notes

### Known Issues / Limitations
- `web-ext lint` warns that `sidePanel.open` is unsupported; the call is guarded and never runs in Firefox (see above).
- Plain HTTP to local devices: the players don't offer HTTPS. Explained in the reviewer notes.

### Rejection History
_None yet._
