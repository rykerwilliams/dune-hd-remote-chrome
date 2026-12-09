# Changelog

## 1.5.0 — 2026-12-09
- Zidoo: the Navigator opens at the folder of the file that's playing, with that file marked. Clicking the Now Playing title jumps there too.

## 1.4.4 — 2026-12-09
- Zidoo: fixed folders with spaces in their names opening empty, and playback starting then dropping back to the main screen for files with spaces in their names. The Zidoo writes spaces in paths as "+", which was being sent back as a literal plus sign; paths now go back exactly as the Zidoo wrote them.
- Zidoo: names with accented or special characters (e.g. "¡Three Amigos!", "WALL·E") are no longer garbled.

## 1.4.3 — 2026-12-09
- Fixed: switching players while something was loading could show the previous player's folders or status.
- Fixed: double-clicking a Zidoo folder could open two levels at once.
- Fixed: Enter on a focused Navigator item pressed OK on the player instead of opening the item.
- Fixed: a device that isn't a player (e.g. a router) showed as "Connected"; it's now reported.
- Fixed: changing a player's address left Chrome's access to the old address in place.
- Fixed: on Dune firmware without the Navigator, it said "Can't reach" instead of explaining.
- **Firefox support:** a Firefox package (Firefox 140+, Android 142+) built from the same code, using Firefox's sidebar in place of Chrome's side panel.
- The side-panel button is hidden in browsers that have neither.
- Added a Playwright test suite (run in Chrome and Firefox), ESLint, Mozilla's add-on linter, and CI.

## 1.4.2 — 2026-12-09
- Zidoo: fixed opening NFS shares. The player sends some paths already encoded, and they were being encoded twice.

## 1.4.1 — 2026-12-09
- Zidoo: fixed browsing into NFS shares (shares opened empty or were treated as files).
- Zidoo: Navigator errors now show the player's own message.

## 1.4.0 — 2026-12-09
- Renamed to **Home Theater Remote**.
- Zidoo support: remote keys, now playing with seeking, and a Navigator that browses drives and network shares and plays files.
- "Find players on my network" scan.
- Buttons a player type doesn't support are greyed out.

## 1.3.1 — 2026-12-09
- Only home-network addresses (private IPs and local names) can be added or contacted.

## 1.3.0 — 2026-12-09
- Navigator tab: browse the player's file browser from Chrome, open folders, play files, open an item's menu on the TV, filter long lists.
- Now Playing bar with title, elapsed/total time and a seek slider.

## 1.2.0 — 2026-12-09
- Multiple players: add, name, edit and remove players, and switch between them from a dropdown.
- Removing a player also removes Chrome's access to its address.
- Your existing player carries over automatically.

## 1.1.0 — 2026-12-09
- Open the remote in Chrome's side panel so it stays open while you browse.
- Asks permission for your player's address only, instead of all websites.
- Screen-reader labels and hover names for icon buttons; status changes are announced.

## 1.0.0 — 2026-12-08
- First release: full remote (navigation, playback, volume, color keys, number pad), live player status, popup and tab modes, keyboard shortcuts, port 80/11080 support.
