# Dune HD Remote for Chrome

A full on-screen remote control for **Dune HD media players**, as a Chrome extension. It talks directly to the player over your home network using Dune's built-in IP Control API — no app, account, or cloud service in between.

Use it as a popup, keep it open in Chrome's **side panel** while you browse, or open it in its own tab and drive the player from your keyboard.

## Features

- Complete remote layout: power, home, eject, mute, A/B/C/D color keys, arrow pad with OK, Back, Info, Top Menu and Pop-up Menu
- Playback: play/pause, stop, rewind, fast forward, previous/next, slow
- Volume, page up/down, audio track, subtitles, zoom, setup
- Number pad, Clear, Search, Mode, Movies/Music/TV, Recent, Favorites, discrete Power On and Standby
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

1. Download this repo (**Code → Download ZIP**) and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Pin the extension (puzzle-piece icon → pin).
5. Click the icon, enter your player's IP address (Dune: **Setup → Network**, or check your router), and click **Save & test**. Allow access when Chrome asks.

**Port:** leave it at **80** for most models. Google-certified Android TV models (such as Homatics Box R 4K Plus and BOXY) use **11080**, and IP Control only works there while the Dune HD Media Center app is running.

Your computer must be on the same network as the player.

## Privacy

The extension only sends commands to the IP address you enter. It stores that address and port locally in Chrome. Nothing else is collected or sent anywhere.

Chrome asks for permission to reach just your player's address, not every website.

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

## License

MIT — see [LICENSE](LICENSE). Not affiliated with Dune HD.
