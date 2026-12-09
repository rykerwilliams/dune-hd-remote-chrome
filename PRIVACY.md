# Privacy Policy — Home Theater Remote

_Last updated: December 9, 2026_

Home Theater Remote is a browser extension (for Chrome and Firefox) that lets you control Dune HD and Zidoo media players on your home network. It is built to keep everything on your own computer and your own network.

## What the extension stores

For each player you add, the extension saves:

- the name you give it (for example "Living room"),
- its address on your home network (for example `10.0.69.11`) and port,
- its type (Dune HD or Zidoo),

plus which player and which tab (Remote or Navigator) you last used.

This is stored locally in your browser on your computer. It is not synced to your Google or Mozilla account and is not sent anywhere.

## What the extension sends, and where

The extension only communicates with the media players you add. When you press a button, browse files or move the seek bar, it sends that command directly to the player's address on your home network. The player's replies (its status, what is playing, and the names of files and folders) are shown to you and are not stored or sent anywhere else.

The extension only allows home-network addresses: private IP ranges (`10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`, `169.254.x.x`) and local device names. It refuses any other address.

When you use **Find players on my network**, the extension checks addresses on your local network to see which devices answer. The results are shown to you and are not saved unless you add a player.

## What the extension does not do

- It does not collect personal information.
- It does not use analytics, tracking, advertising or cookies.
- It does not read or change the web pages you visit.
- It does not contact any server other than the media players on your home network.
- It does not sell or share any data with anyone.

## Permissions

- **Storage**: to remember your players and settings.
- **Side panel** (Chrome) / **sidebar** (Firefox): so you can keep the remote open beside the pages you browse.
- **Access to your players' addresses** (optional, asked per player): so the extension can send commands to each player you add. Your browser asks you for each player's address separately. Removing a player removes that access.

## Deleting your data

Remove a player in the extension's settings (⚙ → Remove), or uninstall the extension, which deletes everything it stored.

## Changes

If this policy changes, the updated version will be posted here with a new date.

## Contact

Questions or concerns: open an issue at https://github.com/rykerwilliams/dune-hd-remote-chrome/issues
