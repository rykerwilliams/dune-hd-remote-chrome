# Dune HD Remote for Chrome

[![Latest release](https://img.shields.io/github/v/release/rykerwilliams/dune-hd-remote-chrome?label=download&color=ff9900)](https://github.com/rykerwilliams/dune-hd-remote-chrome/releases/latest)
![Manifest V3](https://img.shields.io/badge/manifest-v3-4285F4?logo=googlechrome&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
![No tracking](https://img.shields.io/badge/tracking-none-brightgreen)

A full on-screen remote control for **Dune HD media players**, as a Chrome extension. It talks directly to the player over your home network using Dune's built-in IP Control API — no app, account, or cloud service in between.

Use it as a popup, keep it open in Chrome's **side panel** while you browse, or open it in its own tab and drive the player from your keyboard.

<p align="center">
  <img src="docs/remote.png" width="280" alt="The remote: power, color keys, arrow pad with OK, playback, volume and menu buttons">
  &nbsp;&nbsp;
  <img src="docs/remote-more.png" width="280" alt="The remote with the number pad and extra buttons expanded">
</p>

## Features

- Complete remote layout: power, home, eject, mute, A/B/C/D color keys, arrow pad with OK, Back, Info, Top Menu and Pop-up Menu
- Playback: play/pause, stop, rewind, fast forward, previous/next, slow
- Volume, page up/down, audio track, subtitles, zoom, setup
- Number pad, Clear, Search, Mode, Movies/Music/TV, Recent, Favorites, discrete Power On and Standby
- **Multiple players** — name each Dune ("Living room", "Basement") and switch from a dropdown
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

1. Download the latest ZIP from [**Releases**](https://github.com/rykerwilliams/dune-hd-remote-chrome/releases/latest) (or **Code → Download ZIP**) and unzip it somewhere permanent — Chrome loads the extension from that folder.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Pin the extension (puzzle-piece icon → pin).
5. Click the icon, give the player a name, enter its IP address (Dune: **Setup → Network**, or check your router), and click **Save & test**. Allow access when Chrome asks. To add more players, open settings (⚙) and click **+ Add another player**. Chrome asks once for each player's address.

**Port:** leave it at **80** for most models. Google-certified Android TV models (such as Homatics Box R 4K Plus and BOXY) use **11080**, and IP Control only works there while the Dune HD Media Center app is running.

Your computer must be on the same network as the player.

## Privacy

The extension only sends commands to the players you add. It stores their names, addresses and ports locally in Chrome. Nothing else is collected or sent anywhere.

Chrome asks for permission to reach just your players' addresses, not every website. Removing a player also removes that access.

## How it works

Each button sends an HTTP request like:

```
http://<player-ip>/cgi-bin/do?cmd=ir_code&ir_code=E718BF00
```

`ir_code` is the remote's NEC IR code with its bytes reversed (RIGHT is `00 BF 18 E7` on the remote → `E718BF00`). See Dune's docs:

- [IP Control overview](https://dune-hd.com/support/ip_control)
- [Remote IR codes](https://dune-hd.com/support/ir)

## Compatibility

Works with Dune HD models that support IP Control (all models since 2009 on recent firmware). Some buttons only do something on certain models or remotes.

## Troubleshooting

- **Red dot / "Can't reach…"** — check the IP, and that your computer and the Dune are on the same network. If the Dune's IP changes, give it a reserved address in your router.
- **Nothing happens on an Android TV model** — set the port to 11080 and open the Dune HD Media Center app on the player.
- **Popup closed when Chrome asked for permission** — open it again and click Save once more.
- **A button does nothing** — some keys only exist on certain models or remotes.

Found a bug or have a model that behaves differently? [Open an issue](https://github.com/rykerwilliams/dune-hd-remote-chrome/issues/new/choose) with your model and firmware.

## Roadmap

- [ ] Navigator view — browse the player's storage and start playback from Chrome
- [ ] Now Playing — title, progress bar and seeking
- [ ] Auto-discover players on the network

## License

MIT — see [LICENSE](LICENSE). Not affiliated with Dune HD.
