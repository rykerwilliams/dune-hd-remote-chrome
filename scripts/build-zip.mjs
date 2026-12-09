// Builds dist/home-theater-remote-v<version>.zip with only the files Chrome needs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const FILES = ["manifest.json", "popup.html", "panel.html", "popup.css", "popup.js", "icons", "LICENSE"];
const { version } = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const out = `dist/home-theater-remote-v${version}.zip`;

fs.mkdirSync("dist", { recursive: true });
fs.rmSync(out, { force: true });
execFileSync("zip", ["-qr", out, ...FILES], { stdio: "inherit" });
console.log(out);
