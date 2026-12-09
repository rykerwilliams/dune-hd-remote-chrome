// Builds the store packages:
//   dist/home-theater-remote-chrome-v<version>.zip   (Chrome Web Store, Edge, Brave, ...)
//   dist/home-theater-remote-firefox-v<version>.zip  (addons.mozilla.org)
// and unpacked copies in dist/chrome/ and dist/firefox/ (load these to try a build).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readManifest, firefoxManifest } from "./manifests.mjs";

export const FILES = ["popup.html", "panel.html", "popup.css", "popup.js", "icons", "LICENSE"];

const chrome = readManifest();
const targets = { chrome, firefox: firefoxManifest(chrome) };

fs.rmSync("dist", { recursive: true, force: true });
for (const [name, manifest] of Object.entries(targets)) {
  const dir = path.join("dist", name);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of FILES) fs.cpSync(f, path.join(dir, f), { recursive: true });
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  const zip = path.resolve("dist", `home-theater-remote-${name}-v${chrome.version}.zip`);
  execFileSync("zip", ["-qr", "-X", zip, "."], { cwd: dir, stdio: "inherit" });
  console.log(path.relative(process.cwd(), zip));
}
