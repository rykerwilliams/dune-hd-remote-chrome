# Home Theater Remote

[![CI](https://github.com/rykerwilliams/dune-hd-remote-chrome/actions/workflows/ci.yml/badge.svg)](https://github.com/rykerwilliams/dune-hd-remote-chrome/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/rykerwilliams/dune-hd-remote-chrome?label=download&color=ff9900)](https://github.com/rykerwilliams/dune-hd-remote-chrome/releases/latest)
![Manifest V3](https://img.shields.io/badge/manifest-v3-4285F4?logo=googlechrome&logoColor=white)
![Firefox](https://img.shields.io/badge/firefox-140%2B-FF7139?logo=firefoxbrowser&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
![No tracking](https://img.shields.io/badge/tracking-none-brightgreen)

A full on-screen remote control for **Dune HD** and **Zidoo** media players, as a browser extension for **Chrome** (and Edge, Brave and other Chromium browsers) and **Firefox**. It talks directly to your players over your home network using their built-in network control — no app, account, or cloud service in between.

*Unofficial — not affiliated with or endorsed by Dune HD or Zidoo.*

Use it as a popup, keep it open in Chrome's **side panel** or Firefox's **sidebar** while you browse, or open it in its own tab and drive the player from your keyboard.

<p align="center">
  <img src="docs/remote.png" width="280" alt="The remote: power, color keys, arrow pad with OK, playback, volume and menu buttons">
  &nbsp;&nbsp;
  <img src="docs/navigator.png" width="330" alt="The Navigator tab listing a TV season's episode files with breadcrumbs and a filter box">
</p>

## Features

- Complete remote layout: power, home, eject, mute, A/B/C/D color keys, arrow pad with OK, Back, Info, Top Menu and Pop-up Menu
- Playback: play/pause, stop, rewind, fast forward, previous/next, slow
- Volume, page up/down, audio track, subtitles, zoom, setup
- Number pad, Clear, Search, Mode, Movies/Music/TV, Recent, Favorites, discrete Power On and Standby
- **Navigator** — browse and play from Chrome. On a Dune it's a live copy of the TV's file browser (right-click for the item's menu); on a Zidoo it browses the player's drives and network shares directly, and opens at the folder of whatever is playing
- **Now Playing** — title, progress and a slider to jump anywhere in the video
- **Dune HD and Zidoo** — mix both in one remote; buttons a player doesn't have are greyed out
- **Multiple players** — name each one ("Living room", "Theater") and switch from a dropdown
- **Find players** — scans your network for Zidoo and Dune players and fills in the form
- Live player status (Menu, Playing file, Standby, and so on)
- Keyboard shortcuts in side panel/tab mode:

| Key | Action | Key | Action |
|---|---|---|---|
| Arrows | Navigate | Enter | OK |
| Backspace / Esc | Back | Space | Play / Pause |
| `+` / `-` | Volume | `M` | Mute |
| `I` | Info | `S` | Stop |
| `,` / `.` | Rewind / Fast forward | `[` / `]` | Previous / Next |
| `T` | Subtitles | `A` | Audio track |
| `P` | Power | `0`–`9` | Numbers |

## Install

Store listings for Chrome and Firefox are coming. Until then:

**Chrome, Edge, Brave**

1. Download `home-theater-remote-chrome-…zip` from [**Releases**](https://github.com/rykerwilliams/dune-hd-remote-chrome/releases/latest) and unzip it somewhere permanent — the browser loads the extension from that folder.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Pin the extension (puzzle-piece icon → pin).
5. Click the icon, pick the player type (Dune HD or Zidoo), give it a name, enter its IP address — or click **🔍 Find players on my network** (Dune: **Setup → Network**, or check your router), and click **Save & test**. Allow access when Chrome asks. To add more players, open settings (⚙) and click **+ Add another player**. Chrome asks once for each player's address.

**Firefox** (140 or newer)

Firefox only keeps signed add-ons installed, so until the add-on is on addons.mozilla.org you can try it temporarily: download `home-theater-remote-firefox-…zip` from Releases, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick the ZIP. It stays until Firefox restarts.

**Port:** Zidoo uses **9529**. For Dune, leave it at **80** for most models. Google-certified Android TV models (such as Homatics Box R 4K Plus and BOXY) use **11080**, and IP Control only works there while the Dune HD Media Center app is running.

Your computer must be on the same network as the player.

## Privacy

The extension only sends commands to the players you add. It stores their names, addresses and ports locally in Chrome. Nothing else is collected or sent anywhere.

Chrome asks for permission to reach just your players' addresses, not every website. Removing a player also removes that access.

The extension only talks to **home-network addresses**: private IPs (`10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`, `169.254.x.x`) and local names (`dune`, `*.local`, `*.lan`, `*.home.arpa`). Anything else is refused before Chrome is asked for access and again before any command is sent. (Chrome's permission patterns can't describe IP ranges, which is why the manifest lists `http://*/*` as an *optional* permission — nothing is granted until you add a player.)

Full policy: [PRIVACY.md](PRIVACY.md).

## How it works

Each button sends an HTTP request like:

```
http://<player-ip>/cgi-bin/do?cmd=ir_code&ir_code=E718BF00
```

`ir_code` is the remote's NEC IR code with its bytes reversed (RIGHT is `00 BF 18 E7` on the remote → `E718BF00`). See the manufacturers' docs:

- [IP Control overview](https://dune-hd.com/support/ip_control)
- [Dune remote IR codes](https://dune-hd.com/support/ir)
- [Zidoo developer API](https://www.zidoo.tv/Support/developer.html)

## Compatibility

The remote works with Dune HD models that support IP Control (all models since 2009 on recent firmware). Some buttons only do something on certain models or remotes.

The Navigator needs IP Control protocol 5 or newer (firmware from 2019 onward). Tested on a SmartBox 4K Plus II (protocol 6).

**Zidoo:** uses Zidoo's HTTP control API on port 9529 (Z9X, Z9X Pro, UHD series and similar). Zidoo support is new — reports welcome.

## Troubleshooting

- **Red dot / "Can't reach…"** — check the IP, and that your computer and the Dune are on the same network. If the Dune's IP changes, give it a reserved address in your router.
- **Nothing happens on an Android TV model** — set the port to 11080 and open the Dune HD Media Center app on the player.
- **Popup closed when Chrome asked for permission** — open it again and click Save once more.
- **A button does nothing** — some keys only exist on certain models or remotes.

Found a bug or have a model that behaves differently? [Open an issue](https://github.com/rykerwilliams/dune-hd-remote-chrome/issues/new/choose) with your model and firmware.

## Roadmap

- [x] Navigator view
- [x] Now Playing with seeking
- [ ] Audio and subtitle track pickers
- [x] Zidoo players
- [ ] Auto-discover players on the network

## Development

The extension has no build step. Lint and tests use Node.js 22+:

```bash
npm install
npx playwright install chromium
npm run check
```

The Playwright tests drive the real popup in Chrome and Firefox against simulated Dune HD and Zidoo players built from responses captured from real devices. `npm run build` makes both store packages. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE). Not affiliated with Dune HD or Zidoo.
