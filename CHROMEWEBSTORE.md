# Chrome Web Store Listing — Home Theater Remote

> Last Updated: 2026-12-09
>
> Copy-paste source for the Chrome Web Store Developer Dashboard. Keep it in step with `manifest.json`: whenever the name, version, permissions or data handling change, update this file too.

## Store Listing

**Extension Name** (must match `manifest.json`)

```
Home Theater Remote
```

**Short Description** (112 / 132 characters; matches `manifest.json`)

```
On-screen remote for Dune HD and Zidoo media players on your home network. Browse files, play, seek. Unofficial.
```

**Detailed Description** (plain text; the store strips formatting)

```
Control your Dune HD and Zidoo media players from Chrome: a full on-screen remote, a file browser, and a seek bar, all over your home network.

FEATURES
• Full remote: power, home, arrows and OK, back, info, menus, play/pause, stop, rewind, fast forward, previous/next, volume, mute, color keys, number pad, audio track and subtitles
• Navigator: browse folders and start playback from Chrome. On a Dune HD player it shows a live copy of the file browser on your TV; on a Zidoo it browses the player's drives and network shares
• Now Playing: see what's playing, elapsed and total time, and drag to jump anywhere in the video
• Multiple players: name each player ("Living room", "Theater") and switch between them
• Find players: scan your network for players and fill in the setup form in one click
• Keep it open: use it as a popup, in Chrome's side panel, or in its own tab
• Keyboard shortcuts: arrows, Enter for OK, Backspace for Back, Space for play/pause, + and − for volume

HOW TO USE
1. Make sure your computer and your player are on the same home network.
2. Click the extension's icon and choose your player type (Dune HD or Zidoo).
3. Enter the player's IP address, or click "Find players on my network".
4. Click Save & test and allow access to that address when Chrome asks.

PRIVACY
The extension talks only to the media players you add, directly over your home network, and refuses any address that isn't on your home network. Your player names and addresses are stored only in Chrome on your computer. No accounts, no analytics, no tracking, and nothing is sent to any other server.

PERMISSIONS
• "Read and change data" for your player's address — asked separately for each player you add, so the extension can send it commands. Nothing is granted until you add a player.

COMPATIBILITY
Dune HD players with IP Control (browsing needs firmware from 2019 or later). Zidoo players with the network control API on port 9529, such as the Z9X and Z9X Pro.

This is an independent project and is not affiliated with or endorsed by Dune HD or Zidoo.

SUPPORT
Found a bug or have a request? Open an issue: https://github.com/rykerwilliams/dune-hd-remote-chrome/issues

Version 1.5.0: Zidoo support (including NFS and SMB browsing), network scan, and a new name.
```

**Category**

```
Productivity
```

<!-- If the dashboard offers a closer fit (e.g. "Tools" or "Entertainment"), that works too. -->

**Single Purpose**

```
Lets the user control media players on their home network (Dune HD and Zidoo) with an on-screen remote, file browser and playback controls.
```

**Primary Language**: English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Screenshot 1 | 1280×800 | ✅ Ready | `store-assets/screenshot-1-remote.png` |
| Screenshot 2 | 1280×800 | ✅ Ready | `store-assets/screenshot-2-navigator.png` |
| Screenshot 3 | 1280×800 | ✅ Ready | `store-assets/screenshot-3-setup.png` |
| Small Promo Tile | 440×280 | ✅ Ready | `store-assets/promo-small-440x280.png` |
| Marquee Promo Tile | 1400×560 | ✅ Ready | `store-assets/promo-marquee-1400x560.png` |

### Screenshot Notes
1. The remote, connected to a player, with the Now Playing bar.
2. The Navigator on a Dune HD (mirroring the TV's file list) beside a Zidoo (browsing a network share).
3. Adding a player, with "Find players on my network" results.

Screenshots use sample data: fake players and public-domain titles, so they show no real network or library. Regenerate all store and README images with `npm run screenshots` (Node 20+) when the UI changes noticeably.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Saves the user's list of players (the name they choose, the player's home-network address, port and type) and the last selected player and tab, so the remote is ready the next time it opens. Stored locally only. |
| `sidePanel` | permissions | Lets the user open the remote in Chrome's side panel so it stays visible while they browse, instead of closing like a popup when they click elsewhere. |
| `http://*/*` | optional_host_permissions | Needed to send commands to the user's media player, which is a device on their home network at an address that is different in every home (for example 10.0.69.11 or 192.168.1.50), so it can't be listed in advance. This is optional: nothing is granted at install. When the user adds a player, the extension asks Chrome for access to that one address only (for example `http://10.0.69.11/*`). Removing the player removes the access. The extension also refuses any address that isn't a private home-network address. It never reads or changes web pages. |

**Remote code:** No. All code is included in the package; nothing is loaded from the internet.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No.

The player names and addresses the user enters are stored locally in Chrome and are used only to connect to those players. Nothing is transmitted to the developer or any third party.

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | — | No |
| Health info | No | No | — | No |
| Financial info | No | No | — | No |
| Authentication info | No | No | — | No |
| Personal communications | No | No | — | No |
| Location | No | No | — | No |
| Web history | No | No | — | No |
| User activity | No | No | — | No |
| Website content | No | No | — | No |

In the dashboard, leave every data type unchecked.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**

```
https://github.com/rykerwilliams/dune-hd-remote-chrome/blob/main/PRIVACY.md
```

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name**: _fill in_

**Contact Email**: _fill in (shown publicly; Google sends policy notices here, so use one you check)_

**Support URL**

```
https://github.com/rykerwilliams/dune-hd-remote-chrome/issues
```

**Homepage URL**

```
https://github.com/rykerwilliams/dune-hd-remote-chrome
```

## Package

Upload the **Chrome** ZIP that the release workflow attaches to the GitHub release (`home-theater-remote-chrome-vX.Y.Z.zip`), or run `npm run build` and use `dist/`. Don't upload the Firefox ZIP here. It contains only the files Chrome needs: `manifest.json`, `popup.html`, `panel.html`, `popup.css`, `popup.js`, `icons/` and `LICENSE`.

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.5.0 | 2026-12-09 | First store submission: Dune HD and Zidoo remote, Navigator, Now Playing, multiple players, network scan | Draft |

## Review Notes

### Known Issues / Limitations
- The broad optional host permission (`http://*/*`) is the item most likely to draw questions. The justification above explains why the address can't be fixed in advance and that access is requested per player.
- "Find players" checks addresses on the local network to see what answers. It never reads any response without the user's permission and never contacts addresses outside the home network.
- Dune HD and Zidoo are named only to say which players the extension works with. The listing, graphics and description say it's unofficial.

### Rejection History
_None yet._
